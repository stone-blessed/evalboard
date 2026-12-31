// Coach voice engine with Web Audio mastering chain and 60fps lip-sync analyser.
// Uses on-device Supertonic 3 neural TTS (M5) in a background Web Worker,
// RMS normalized (0.24) with 140ms lead / 150ms tail padding,
// lowshelf warmth -> GainNode(1.68) -> DynamicsCompressor -> AnalyserNode,
// with automatic browser SpeechSynthesis fallback if needed.

const COACH_MASTER_GAIN = 1.68; // +4.5 dB presence lift at 75% default volume
const BASE_VOICE_RATE = 1.07;   // Natural baseline cadence shown as 1.00x in UI
const VOICE_PITCH_RATIO = 1.007; // 10% deeper than 1.015x: natural smooth baritone sweet spot
const SYNTH_SPEED_COMP = Number((BASE_VOICE_RATE / VOICE_PITCH_RATIO).toFixed(3)); // Neural duration speed preserving exact 1.07x cadence
const LEAD_SILENCE_SEC = 0.14;  // 140ms leading silence to prevent onset clipping
const TAIL_SILENCE_SEC = 0.15;  // 150ms trailing silence
const TARGET_RMS = 0.24;        // Target RMS loudness for speech normalization
const MAX_CACHE_ENTRIES = 72;   // Bounded LRU cache (~80-110MB max instead of unbounded 300MB+)

export class CoachVoiceEngine {
  constructor({ onSpeakingChange, onMouthLevel, onStatus }) {
    this.onSpeakingChange = onSpeakingChange || (() => {});
    this.onMouthLevel = onMouthLevel || (() => {});
    this.onStatus = onStatus || (() => {});

    this.enabled = true;
    this.speed = 1.0;   // User-facing multiplier (1.00x UI = 1.07x actual playback)
    this.volume = 0.75; // 0.0 to 1.0 (0.75 maps to mastered COACH_MASTER_GAIN)
    this.voiceId = 'M5';

    this.audioCtx = null;
    this.busInput = null;
    this.gainNode = null;
    this.analyser = null;
    this.ampBuf = null;
    this.activeSource = null;

    // Dedicated Supertonic Web Worker
    this.stWorker = null;
    this.stState = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    this.stPending = new Map();
    this.stReqSeq = 0;

    // Decoded AudioBuffer RAM cache & in-flight synthesis deduplication
    this.bufferCache = new Map();
    this.inflightSynth = new Map();

    this.playSeq = 0;
    this.speakDelayTimer = null;
    this.lipSyncRaf = null;
    this.synthMouthTimer = null;
    this.speaking = false;
    this.preferredBrowserVoice = null;

    this.initBrowserVoices();
  }

  initBrowserVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickBest = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const en = voices.filter(v => /^en/i.test(v.lang));
      const rankedNames = [
        'Daniel', 'Oliver', 'Arthur', 'Google UK English Male',
        'Microsoft Guy', 'Microsoft Ryan', 'Alex', 'Samantha', 'Google US English'
      ];
      for (const name of rankedNames) {
        const hit = en.find(v => v.name.toLowerCase().includes(name.toLowerCase()));
        if (hit) { this.preferredBrowserVoice = hit; return; }
      }
      this.preferredBrowserVoice = en.find(v => !v.localService) || en[0] || voices[0] || null;
    };
    pickBest();
    window.speechSynthesis.onvoiceschanged = pickBest;
  }

  ensureSupertonicWorker() {
    if (this.stWorker) return this.stWorker;
    this.stState = 'loading';
    this.onStatus({ state: 'loading', pct: 0, message: 'Loading coach voice...' });

    const worker = new Worker('./js/supertonic-worker.js', { type: 'module' });
    worker.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'status') {
        this.stState = msg.state;
        this.onStatus(msg);
      } else if (msg.type === 'audio') {
        const req = this.stPending.get(msg.id);
        if (req) {
          this.stPending.delete(msg.id);
          req.resolve({ samples: msg.samples, sampleRate: msg.sampleRate });
        }
      } else if (msg.type === 'cancelled') {
        const req = this.stPending.get(msg.id);
        if (req) {
          this.stPending.delete(msg.id);
          req.reject(new Error('__CANCELLED__'));
        }
      } else if (msg.type === 'error') {
        const req = this.stPending.get(msg.id);
        if (req) {
          this.stPending.delete(msg.id);
          req.reject(new Error(msg.message || 'Voice synthesis error'));
        }
      }
    };
    worker.onerror = (err) => {
      this.stState = 'error';
      this.onStatus({ state: 'error', message: err.message || 'Voice worker failed' });
      for (const req of this.stPending.values()) req.reject(new Error('Worker crashed'));
      this.stPending.clear();
    };
    worker.postMessage({ type: 'init' });
    this.stWorker = worker;
    return worker;
  }

  getEffectiveRate() {
    return this.speed * BASE_VOICE_RATE;
  }

  // Keep Web Audio playbackRate locked to VOICE_PITCH_RATIO so changing speed never pitch-shifts the voice
  getPlaybackRate() {
    return VOICE_PITCH_RATIO;
  }

  // Pass user speed into neural duration synthesis (clamped to Supertonic's natural cadence range)
  getSynthSpeed() {
    return Number(Math.max(0.78, Math.min(1.48, this.speed * SYNTH_SPEED_COMP)).toFixed(3));
  }

  setSpeed(newSpeed) {
    this.speed = newSpeed;
  }

  setVolume(newVolume) {
    this.volume = Math.max(0.1, Math.min(1.0, Number(newVolume) || 0.75));
    if (this.gainNode) {
      try { this.gainNode.gain.value = COACH_MASTER_GAIN * (this.volume / 0.75); } catch (e) {}
    }
  }

  prewarm() {
    try { this.ensureSupertonicWorker(); } catch (e) {}
  }

  ensureAudioBus() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
    }
    if (!this.busInput) {
      // Broadcast baritone mastering chain: clean low-cut -> chest warmth -> de-rasp dip -> silk polish -> gain -> limiter -> lip-sync
      const lowCut = this.audioCtx.createBiquadFilter();
      lowCut.type = 'highpass';
      lowCut.frequency.value = 65;
      lowCut.Q.value = 0.7;

      const warmth = this.audioCtx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 165;
      warmth.gain.value = 1.9;

      const deRasp = this.audioCtx.createBiquadFilter();
      deRasp.type = 'peaking';
      deRasp.frequency.value = 3200;
      deRasp.Q.value = 1.35;
      deRasp.gain.value = -1.7;

      const silkTop = this.audioCtx.createBiquadFilter();
      silkTop.type = 'highshelf';
      silkTop.frequency.value = 7500;
      silkTop.gain.value = -0.5;

      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = COACH_MASTER_GAIN * (this.volume / 0.75);

      const limiter = this.audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -3.0;
      limiter.knee.value = 6.0;
      limiter.ratio.value = 10.0;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.12;

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.55;
      this.ampBuf = new Uint8Array(this.analyser.fftSize);

      lowCut.connect(warmth);
      warmth.connect(deRasp);
      deRasp.connect(silkTop);
      silkTop.connect(this.gainNode);
      this.gainNode.connect(limiter);
      limiter.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this.busInput = lowCut;
    }
    return this.audioCtx;
  }

  buildMasteredAudioBuffer(samples, sr) {
    // RMS loudness normalization (0.24) + 140ms lead silence + 150ms tail
    let sumSq = 0;
    for (let i = 0; i < samples.length; i++) sumSq += samples[i] * samples[i];
    const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
    const gain = rms > 0.0008 ? Math.min(4.0, TARGET_RMS / rms) : 1.0;

    const leadSamples = Math.round(sr * LEAD_SILENCE_SEC);
    const tailSamples = Math.round(sr * TAIL_SILENCE_SEC);
    const ctx = this.ensureAudioBus();
    const buf = ctx.createBuffer(1, leadSamples + samples.length + tailSamples, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      // Soft peak safety limiter
      let v = samples[i] * gain;
      if (v > 0.96) v = 0.96 + (v - 0.96) * 0.1;
      else if (v < -0.96) v = -0.96 + (v + 0.96) * 0.1;
      ch[leadSamples + i] = Math.max(-0.99, Math.min(0.99, v));
    }
    return buf;
  }

  getCache(key) {
    if (!this.bufferCache.has(key)) return null;
    const buf = this.bufferCache.get(key);
    // Refresh recency for true LRU eviction
    this.bufferCache.delete(key);
    this.bufferCache.set(key, buf);
    return buf;
  }

  putCache(key, buf) {
    if (this.bufferCache.has(key)) this.bufferCache.delete(key);
    while (this.bufferCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.bufferCache.keys().next().value;
      this.bufferCache.delete(oldest);
    }
    this.bufferCache.set(key, buf);
  }

  makeCacheKey(cleanText, synthSpeed = this.getSynthSpeed()) {
    return `st:${this.voiceId}:${synthSpeed}:${cleanText}`;
  }

  async synthesizeSupertonicBuffer(text, priority = 'high') {
    const clean = String(text || '').trim();
    const synthSpeed = this.getSynthSpeed();
    const cacheKey = this.makeCacheKey(clean, synthSpeed);
    const cached = this.getCache(cacheKey);
    if (cached) return cached;
    if (this.inflightSynth.has(cacheKey)) return this.inflightSynth.get(cacheKey);

    const worker = this.ensureSupertonicWorker();
    const id = ++this.stReqSeq;

    const promise = new Promise((resolve, reject) => {
      this.stPending.set(id, { resolve, reject });
      worker.postMessage({
        type: 'synth',
        id,
        text: clean,
        voice: this.voiceId,
        speed: synthSpeed,
        steps: 10,
        silenceDuration: 0.22,
        priority
      });
    }).then(({ samples, sampleRate }) => {
      const buf = this.buildMasteredAudioBuffer(samples, sampleRate);
      this.putCache(cacheKey, buf);
      this.inflightSynth.delete(cacheKey);
      return buf;
    }).catch((err) => {
      this.inflightSynth.delete(cacheKey);
      throw err;
    });

    this.inflightSynth.set(cacheKey, promise);
    return promise;
  }

  // Silently pre-synthesize upcoming lines in RAM so pressing Next/Prev plays instantaneously!
  prefetchLines(lines = []) {
    if (!this.enabled || this.stState !== 'ready') return;
    const synthSpeed = this.getSynthSpeed();
    for (const raw of lines) {
      const clean = String(raw || '').trim();
      if (!clean) continue;
      const cacheKey = this.makeCacheKey(clean, synthSpeed);
      if (this.bufferCache.has(cacheKey) || this.inflightSynth.has(cacheKey)) continue;
      this.synthesizeSupertonicBuffer(clean, 'low').catch(() => {});
    }
  }

  stop() {
    this.playSeq++;
    if (this.speakDelayTimer) { clearTimeout(this.speakDelayTimer); this.speakDelayTimer = null; }
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop(0);
        this.activeSource.disconnect();
      } catch (e) {}
      this.activeSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    this.setSpeaking(false);
  }

  setSpeaking(active, useAnalyser = true) {
    this.speaking = active;
    this.onSpeakingChange(active);
    if (this.lipSyncRaf) { cancelAnimationFrame(this.lipSyncRaf); this.lipSyncRaf = null; }
    if (this.synthMouthTimer) { clearInterval(this.synthMouthTimer); this.synthMouthTimer = null; }

    if (!active) {
      this.onMouthLevel(0);
      return;
    }

    if (useAnalyser && this.analyser && this.ampBuf) {
      const tick = () => {
        if (!this.speaking) { this.onMouthLevel(0); return; }
        this.analyser.getByteTimeDomainData(this.ampBuf);
        let sum = 0;
        for (let i = 0; i < this.ampBuf.length; i++) {
          const v = (this.ampBuf[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this.ampBuf.length);
        this.onMouthLevel(Math.min(1, rms * 3.8));
        this.lipSyncRaf = requestAnimationFrame(tick);
      };
      this.lipSyncRaf = requestAnimationFrame(tick);
    } else {
      let phase = 0;
      this.synthMouthTimer = setInterval(() => {
        if (!this.speaking) { this.onMouthLevel(0); return; }
        phase += 0.45 * this.getEffectiveRate();
        const lvl = Math.max(0.08, Math.min(0.92, (Math.sin(phase) * 0.42 + Math.sin(phase * 2.3) * 0.25 + 0.48)));
        this.onMouthLevel(lvl);
      }, 55);
    }
  }

  playAudioBuffer(buffer, mySeq, onDone) {
    const ctx = this.ensureAudioBus();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = this.getPlaybackRate();
    src.connect(this.busInput);
    this.activeSource = src;
    this.setSpeaking(true, true);

    src.onended = () => {
      try { src.disconnect(); } catch (e) {}
      if (mySeq === this.playSeq) {
        this.activeSource = null;
        this.setSpeaking(false);
      }
      if (onDone) onDone();
    };
    // Schedule 15ms ahead on the Web Audio clock for clean attack timing
    src.start(ctx.currentTime + 0.015);
  }

  speakBrowser(text, emotionKey, mySeq, onDone) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onDone) onDone();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      if (this.preferredBrowserVoice) utt.voice = this.preferredBrowserVoice;
      utt.lang = 'en-US';
      const emoRate = (emotionKey === 'dejected' || emotionKey === 'soul_left') ? 0.90 : (['brilliant', 'mindblown', 'crowned', 'dominating', 'stern', 'shocked', 'unhinged'].includes(emotionKey) ? 1.04 : 0.96);
      const emoPitch = (emotionKey === 'dejected' || emotionKey === 'soul_left') ? 0.87 : (emotionKey === 'unhinged' ? 0.84 : (['brilliant', 'mindblown', 'crowned', 'dominating'].includes(emotionKey) ? 1.05 : 0.95));
      utt.rate = Math.max(0.7, Math.min(1.5, this.getEffectiveRate() * emoRate));
      utt.pitch = emoPitch;
      utt.volume = Math.max(0.15, Math.min(1.0, this.volume));

      utt.onstart = () => { if (mySeq === this.playSeq) this.setSpeaking(true, false); };
      utt.onend = () => { if (mySeq === this.playSeq) this.setSpeaking(false); if (onDone) onDone(); };
      utt.onerror = () => { if (mySeq === this.playSeq) this.setSpeaking(false); if (onDone) onDone(); };
      window.speechSynthesis.speak(utt);
    } catch (e) {
      if (onDone) onDone();
    }
  }

  speak(text, { delayMs = 0, emotionKey = 'calm', onDone = null } = {}) {
    this.stop();
    if (!this.enabled || !text || !text.trim()) {
      if (onDone) onDone();
      return;
    }
    const mySeq = ++this.playSeq;

    // If already cached in RAM, decode/play immediately; otherwise start synthesis cleanly after tiny delay
    const cacheKey = this.makeCacheKey(text.trim());
    const cachedBuf = this.getCache(cacheKey);
    const isCached = !!cachedBuf;
    let bufPromise = isCached ? Promise.resolve(cachedBuf) : null;

    const launch = async () => {
      if (mySeq !== this.playSeq) return;
      if (!bufPromise) {
        bufPromise = this.synthesizeSupertonicBuffer(text, 'high');
      }
      if (bufPromise) {
        try {
          const ctx = this.ensureAudioBus();
          if (ctx.state === 'suspended') await ctx.resume();
          const buf = await bufPromise;
          if (mySeq !== this.playSeq) return;
          this.playAudioBuffer(buf, mySeq, onDone);
          return;
        } catch (err) {
          if (err && err.message === '__CANCELLED__') return;
          if (mySeq !== this.playSeq) return;
          this.onStatus({ state: 'error', message: 'Using browser voice fallback' });
        }
      }
      if (mySeq === this.playSeq) this.speakBrowser(text, emotionKey, mySeq, onDone);
    };

    const waitMs = delayMs > 0 ? delayMs : (isCached ? 0 : 45);
    if (waitMs > 0) this.speakDelayTimer = setTimeout(launch, waitMs);
    else launch();
  }
}

// ---------- Studio-Recorded Wooden Chessboard & Game Over Audio Engine ----------

const SFX_FILES = {
  move:    './assets/sfx/move.mp3',
  capture: './assets/sfx/capture.mp3',
  castle:  './assets/sfx/castle.mp3',
  check:   './assets/sfx/check.mp3',
  promote: './assets/sfx/promote.mp3',
  wrong:   './assets/sfx/wrong.mp3',
  victory: './assets/sfx/victory.mp3',
  draw:    './assets/sfx/draw.mp3',
  defeat:  './assets/sfx/defeat.mp3'
};

const sfxBufferCache = new Map();
const sfxLoadingPromises = new Map();

function getSfxContext() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!window.__chessSfxCtx) window.__chessSfxCtx = new AC();
  const ctx = window.__chessSfxCtx;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!window.__chessSfxBus || window.__chessSfxBus.context !== ctx) {
    // Studio hardwood mastering bus: warm body + crisp wood-grain presence + subtle tabletop early reflection
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowshelf';
    warmth.frequency.value = 180;
    warmth.gain.value = 1.3;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2300;
    presence.Q.value = 1.05;
    presence.gain.value = 1.5;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -4;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.08;

    const master = ctx.createGain();
    master.gain.value = 1.06;

    // Whisper-subtle 11ms wooden parlor early reflection (adds depth without audible echo)
    const erDelay = ctx.createDelay(0.05);
    erDelay.delayTime.value = 0.011;
    const erFilter = ctx.createBiquadFilter();
    erFilter.type = 'lowpass';
    erFilter.frequency.value = 1650;
    const erGain = ctx.createGain();
    erGain.gain.value = 0.12;

    warmth.connect(presence);
    presence.connect(comp);
    presence.connect(erDelay);
    erDelay.connect(erFilter);
    erFilter.connect(erGain);
    erGain.connect(comp);

    comp.connect(master);
    master.connect(ctx.destination);
    window.__chessSfxBus = warmth;
  }
  return { ctx, bus: window.__chessSfxBus };
}

function loadSfxBuffer(key) {
  if (sfxBufferCache.has(key)) return Promise.resolve(sfxBufferCache.get(key));
  if (sfxLoadingPromises.has(key)) return sfxLoadingPromises.get(key);
  const url = SFX_FILES[key];
  if (!url) return Promise.resolve(null);

  const p = fetch(url)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then(arr => {
      const { ctx } = getSfxContext();
      return ctx.decodeAudioData(arr.slice(0));
    })
    .then(buf => {
      sfxBufferCache.set(key, buf);
      sfxLoadingPromises.delete(key);
      return buf;
    })
    .catch(() => {
      sfxLoadingPromises.delete(key);
      return null;
    });

  sfxLoadingPromises.set(key, p);
  return p;
}

export function prewarmBoardSfx() {
  for (const key of Object.keys(SFX_FILES)) {
    loadSfxBuffer(key).catch(() => {});
  }
}

function playDecodedSfx(key, { delaySec = 0, gain = 1.0, rate = 1.0, jitter = 0, pan = 0 } = {}) {
  const { ctx, bus } = getSfxContext();
  const playBuf = (buf) => {
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const r = jitter > 0 ? rate * (1 + (Math.random() * 2 - 1) * jitter) : rate;
    src.playbackRate.value = r;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    let panner = null;
    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.45, Math.min(0.45, pan));
      g.connect(panner);
      panner.connect(bus);
    } else {
      g.connect(bus);
    }
    src.onended = () => {
      try { src.disconnect(); } catch (e) {}
      try { g.disconnect(); } catch (e) {}
      if (panner) { try { panner.disconnect(); } catch (e) {} }
    };
    src.start(ctx.currentTime + Math.max(0.003, delaySec));
  };

  if (sfxBufferCache.has(key)) {
    playBuf(sfxBufferCache.get(key));
  } else {
    loadSfxBuffer(key).then(playBuf).catch(() => {});
  }
}

function pieceWeightTuning(pieceChar) {
  // Subtle physical Staunton piece weight acoustics: heavy K/Q/R deeper, pawns slightly snappier
  if (pieceChar === 'K' || pieceChar === 'Q' || pieceChar === 'R') return { rate: 0.945, gain: 1.06 };
  if (pieceChar === 'P') return { rate: 1.065, gain: 0.93 };
  return { rate: 1.0, gain: 1.0 };
}

export function playBoardSfx(soundOn, move, customType = null, { pan = 0, piece = null } = {}) {
  if (!soundOn) return;
  try {
    let type = customType;
    const san = (move && move.s) ? move.s : '';
    const pieceChar = piece || (move && move.piece) || (san && /^[KQRBN]/.test(san) ? san[0] : 'P');
    const wt = pieceWeightTuning(pieceChar);

    if (!type && move) {
      if (san.endsWith('#')) type = 'checkmate';
      else if (san.includes('=')) type = 'promote';
      else if (san === 'O-O' || san === 'O-O-O' || san === '0-0' || san === '0-0-0') type = 'castle';
      else if (san.includes('+')) type = 'check';
      else if (san.includes('x')) type = 'capture';
      else type = 'move';
    }

    if (type === 'checkmate') {
      // Authoritative check/capture strike + deep resonant finality knock
      playDecodedSfx(san.includes('x') ? 'capture' : 'check', { gain: 1.08, rate: 0.97, pan });
      playDecodedSfx('move', { delaySec: 0.048, gain: 0.62, rate: 0.84, pan });
    } else if (type === 'capture') {
      playDecodedSfx('capture', { gain: 1.12 * wt.gain, rate: wt.rate, jitter: 0.018, pan });
    } else if (type === 'castle') {
      playDecodedSfx('castle', { gain: 1.04, rate: 1.0, jitter: 0.015, pan });
    } else if (type === 'promote') {
      playDecodedSfx('move', { delaySec: 0.003, gain: 0.92, rate: 1.04, pan });
      playDecodedSfx('promote', { delaySec: 0.06, gain: 0.98, rate: 1.0, pan: pan * 0.5 });
    } else if (type === 'check') {
      playDecodedSfx('check', { gain: 1.06, rate: 1.0, jitter: 0.015, pan });
    } else if (type === 'success' || type === 'drill_success') {
      playDecodedSfx('move', { delaySec: 0.003, gain: 0.86, rate: 1.03, pan });
      playDecodedSfx('promote', { delaySec: 0.055, gain: 1.02, rate: 1.05 });
    } else if (type === 'wrong' || type === 'blunder') {
      playDecodedSfx('wrong', { gain: 0.88, rate: 1.0 });
    } else {
      playDecodedSfx('move', { gain: 1.0 * wt.gain, rate: wt.rate, jitter: 0.025, pan });
    }
  } catch (e) {}
}

export function playGameOverSfx(soundOn, outcome = 'win') {
  if (!soundOn || !outcome || outcome === 'none') return;
  try {
    if (outcome === 'win') {
      playDecodedSfx('victory', { delaySec: 0.14, gain: 1.04, rate: 1.0 });
    } else if (outcome === 'draw') {
      playDecodedSfx('draw', { delaySec: 0.14, gain: 0.96, rate: 1.0 });
    } else if (outcome === 'loss') {
      playDecodedSfx('defeat', { delaySec: 0.14, gain: 0.96, rate: 1.0 });
    }
  } catch (e) {}
}
