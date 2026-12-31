// Coach voice engine with Web Audio mastering chain and 60fps lip-sync analyser.
// Supports on-device Kokoro-82M (StyleTTS 2 neural voices: Fenrir, Michael, George, Lewis)
// and classic Supertonic 3 (M5) in dedicated Web Workers, RMS normalized (0.24) with
// clean broadcast EQ + limiter + AnalyserNode, and automatic browser SpeechSynthesis fallback.

const COACH_MASTER_GAIN = 1.68; // +4.5 dB presence lift at 75% default volume
const BASE_VOICE_RATE = 1.07;   // Natural baseline cadence for Supertonic M5 shown as 1.00x in UI
const VOICE_PITCH_RATIO = 1.007; // Supertonic M5 baritone tuning
const SYNTH_SPEED_COMP = Number((BASE_VOICE_RATE / VOICE_PITCH_RATIO).toFixed(3));
const KOKORO_BASE_SPEED = 1.03; // Crisp, unhurried GM cadence for Kokoro-82M
const LEAD_SILENCE_SEC = 0.08;  // 80ms leading silence prevents onset clipping while staying snappy
const TAIL_SILENCE_SEC = 0.10;  // 100ms trailing silence for clean sentence joins
const TARGET_RMS = 0.24;        // Target RMS loudness for speech normalization
const MAX_CACHE_ENTRIES = 96;   // Bounded LRU cache (sentence chunks are compact)
const SYNTH_TIMEOUT_MS = 14000; // Guard against stalled worker synthesis

export const COACH_VOICE_PRESETS = [
  { id: 'kokoro:am_fenrir',  engine: 'kokoro',     voice: 'am_fenrir',  label: 'Fenrir · Deep Natural (Studio)' },
  { id: 'kokoro:am_michael', engine: 'kokoro',     voice: 'am_michael', label: 'Michael · Crisp American (Studio)' },
  { id: 'kokoro:bm_george',  engine: 'kokoro',     voice: 'bm_george',  label: 'George · British GM (Studio)' },
  { id: 'kokoro:bm_lewis',   engine: 'kokoro',     voice: 'bm_lewis',   label: 'Lewis · Smooth British (Studio)' },
  { id: 'supertonic:M5',     engine: 'supertonic', voice: 'M5',         label: 'Classic Baritone (Supertonic M5)' }
];

export const DEFAULT_VOICE_PRESET = 'kokoro:am_fenrir';

function resolveVoicePreset(id) {
  return COACH_VOICE_PRESETS.find(v => v.id === id) || COACH_VOICE_PRESETS[0];
}

export class CoachVoiceEngine {
  constructor({ onSpeakingChange, onMouthLevel, onStatus }) {
    this.onSpeakingChange = onSpeakingChange || (() => {});
    this.onMouthLevel = onMouthLevel || (() => {});
    this.onStatus = onStatus || (() => {});

    this.enabled = true;
    this.speed = 1.0;   // User-facing multiplier (1.00x UI)
    this.volume = 0.75; // 0.0 to 1.0 (0.75 maps to mastered COACH_MASTER_GAIN)
    this.voicePresetId = DEFAULT_VOICE_PRESET;
    this.voiceId = 'am_fenrir';
    this.activeEngine = 'kokoro'; // 'kokoro' | 'supertonic'

    this.audioCtx = null;
    this.busInput = null;
    this.gainNode = null;
    this.analyser = null;
    this.ampBuf = null;
    this.activeSource = null;

    // Dedicated Neural TTS Web Workers (lazy-loaded on demand)
    this.workers = { kokoro: null, supertonic: null };
    this.workerStates = { kokoro: 'idle', supertonic: 'idle' };
    this.workerPending = { kokoro: new Map(), supertonic: new Map() };
    this.workerReqSeq = 0;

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

  ensureWorker(engine = this.activeEngine) {
    if (this.workers[engine]) return this.workers[engine];
    this.workerStates[engine] = 'loading';
    if (engine === this.activeEngine) {
      this.onStatus({ state: 'loading', pct: 0, message: 'Loading coach voice...' });
    }

    const scriptPath = engine === 'kokoro' ? './js/kokoro-worker.js' : './js/supertonic-worker.js';
    const worker = new Worker(scriptPath, { type: 'module' });
    const pendingMap = this.workerPending[engine];

    worker.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'status') {
        this.workerStates[engine] = msg.state;
        if (engine === this.activeEngine) this.onStatus(msg);
      } else if (msg.type === 'audio') {
        const req = pendingMap.get(msg.id);
        if (req) {
          pendingMap.delete(msg.id);
          req.resolve({ samples: msg.samples, sampleRate: msg.sampleRate });
        }
      } else if (msg.type === 'cancelled') {
        const req = pendingMap.get(msg.id);
        if (req) {
          pendingMap.delete(msg.id);
          req.reject(new Error('__CANCELLED__'));
        }
      } else if (msg.type === 'error') {
        const req = pendingMap.get(msg.id);
        if (req) {
          pendingMap.delete(msg.id);
          req.reject(new Error(msg.message || 'Voice synthesis error'));
        }
      }
    };
    worker.onerror = (err) => {
      this.workerStates[engine] = 'error';
      if (engine === this.activeEngine) {
        this.onStatus({ state: 'error', message: err.message || 'Voice worker failed' });
      }
      for (const req of pendingMap.values()) req.reject(new Error('Worker crashed'));
      pendingMap.clear();
    };
    worker.postMessage({ type: 'init' });
    this.workers[engine] = worker;
    return worker;
  }

  setVoicePreset(presetId) {
    const preset = resolveVoicePreset(presetId);
    this.voicePresetId = preset.id;
    this.activeEngine = preset.engine;
    this.voiceId = preset.voice;
    if (this.enabled) {
      const st = this.workerStates[this.activeEngine];
      if (st === 'ready') this.onStatus({ state: 'ready', pct: 100 });
      else this.prewarm();
    }
  }

  getEffectiveRate() {
    return this.speed * (this.activeEngine === 'kokoro' ? KOKORO_BASE_SPEED : BASE_VOICE_RATE);
  }

  // Keep Web Audio playbackRate clean (1.0 for Kokoro, 1.007 for Supertonic M5) so speed never pitch-shifts
  getPlaybackRate(engine = this.activeEngine) {
    return engine === 'kokoro' ? 1.0 : VOICE_PITCH_RATIO;
  }

  // Pass user speed into neural duration synthesis
  getSynthSpeed(engine = this.activeEngine) {
    if (engine === 'kokoro') {
      return Number(Math.max(0.78, Math.min(1.42, this.speed * KOKORO_BASE_SPEED)).toFixed(3));
    }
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
    try { this.ensureWorker(this.activeEngine); } catch (e) {}
  }

  // Must be called synchronously inside user click/keydown gestures so Chrome/Safari never deadlock AudioContext!
  unlockAudio() {
    try {
      const ctx = this.ensureAudioBus();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch (e) {}
  }

  async ensureAudioResumed(ctx) {
    if (!ctx || ctx.state === 'running') return true;
    try {
      await Promise.race([
        ctx.resume(),
        new Promise((resolve) => setTimeout(resolve, 350))
      ]);
    } catch (e) {}
    return ctx.state === 'running';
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

  makeCacheKey(cleanText, synthSpeed = this.getSynthSpeed(), engine = this.activeEngine, voice = this.voiceId) {
    return `${engine}:${voice}:${synthSpeed}:${cleanText}`;
  }

  cleanTextForSpeech(raw) {
    return String(raw || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\u2014|\u2013/g, ', ')
      .replace(/\.{2,}/g, ', ')
      .replace(/\?!/g, '?')
      .replace(/!{2,}/g, '!')
      .replace(/\s+/g, ' ')
      .trim();
  }

  splitIntoSentences(clean) {
    if (!clean) return [];
    // Split multi-sentence commentary into crisp chunks so Sentence 1 plays immediately while Sentence 2 synthesizes!
    const rawParts = clean.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
    if (rawParts.length <= 1) return [clean];
    const merged = [];
    for (const part of rawParts) {
      if (merged.length && merged[merged.length - 1].length < 22) {
        merged[merged.length - 1] += ' ' + part;
      } else {
        merged.push(part);
      }
    }
    return merged;
  }

  async synthesizeNeuralBuffer(text, priority = 'high', engine = this.activeEngine, voice = this.voiceId, reqSeq = this.playSeq) {
    const clean = this.cleanTextForSpeech(text);
    const synthSpeed = this.getSynthSpeed(engine);
    const cacheKey = this.makeCacheKey(clean, synthSpeed, engine, voice);
    const cached = this.getCache(cacheKey);
    if (cached) return cached;
    if (this.inflightSynth.has(cacheKey)) {
      const existing = this.inflightSynth.get(cacheKey);
      // Only share an in-flight promise if it belongs to the same active playSeq (never latch onto a soon-to-be-cancelled prior move!)
      if (priority === 'low' || (existing.priority === 'high' && existing.reqSeq === reqSeq)) return existing.promise;
    }

    const worker = this.ensureWorker(engine);
    const pendingMap = this.workerPending[engine];
    const id = ++this.workerReqSeq;

    const promise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (pendingMap.has(id)) {
          pendingMap.delete(id);
          reject(new Error('Voice synthesis timed out'));
        }
      }, SYNTH_TIMEOUT_MS);
      pendingMap.set(id, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });
      worker.postMessage({
        type: 'synth',
        id,
        text: clean,
        voice,
        speed: synthSpeed,
        steps: 10,
        silenceDuration: 0.22,
        priority
      });
    }).then(({ samples, sampleRate }) => {
      const buf = this.buildMasteredAudioBuffer(samples, sampleRate);
      this.putCache(cacheKey, buf);
      if (this.inflightSynth.get(cacheKey)?.promise === promise) this.inflightSynth.delete(cacheKey);
      return buf;
    }).catch((err) => {
      if (this.inflightSynth.get(cacheKey)?.promise === promise) this.inflightSynth.delete(cacheKey);
      throw err;
    });

    this.inflightSynth.set(cacheKey, { promise, priority, reqSeq });
    return promise;
  }

  // Gently pre-synthesize the next line's first sentence in RAM only when idle & worker is ready
  prefetchLines(lines = []) {
    if (!this.enabled || this.workerStates[this.activeEngine] !== 'ready') return;
    const engine = this.activeEngine;
    const voice = this.voiceId;
    const synthSpeed = this.getSynthSpeed(engine);
    for (const raw of lines) {
      const clean = this.cleanTextForSpeech(raw);
      if (!clean) continue;
      const chunks = this.splitIntoSentences(clean);
      for (const ch of chunks) {
        const cacheKey = this.makeCacheKey(ch, synthSpeed, engine, voice);
        if (this.bufferCache.has(cacheKey) || this.inflightSynth.has(cacheKey)) continue;
        this.synthesizeNeuralBuffer(ch, 'low', engine, voice).catch(() => {});
      }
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

  playAudioBufferAsync(buffer, mySeq, engine = this.activeEngine, keepSpeakingAfter = false) {
    return new Promise((resolve) => {
      if (mySeq !== this.playSeq) { resolve(false); return; }
      const ctx = this.ensureAudioBus();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = this.getPlaybackRate(engine);
      src.connect(this.busInput);
      this.activeSource = src;
      if (!this.speaking) this.setSpeaking(true, true);

      src.onended = () => {
        try { src.disconnect(); } catch (e) {}
        if (mySeq === this.playSeq) {
          this.activeSource = null;
          if (!keepSpeakingAfter) this.setSpeaking(false);
        }
        resolve(mySeq === this.playSeq);
      };
      src.start(ctx.currentTime + 0.012);
    });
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
    const clean = this.cleanTextForSpeech(text);
    if (!this.enabled || !clean) {
      if (onDone) onDone();
      return;
    }
    // Unlock AudioContext synchronously inside the user's click/key gesture!
    this.unlockAudio();
    const mySeq = ++this.playSeq;

    const engine = this.activeEngine;
    const voice = this.voiceId;
    const synthSpeed = this.getSynthSpeed(engine);
    const sentences = this.splitIntoSentences(clean);
    const firstKey = this.makeCacheKey(sentences[0], synthSpeed, engine, voice);
    const firstCached = this.getCache(firstKey);

    const launch = async () => {
      if (mySeq !== this.playSeq) return;

      // If neural model is still downloading its first-time weights, inform user cleanly & don't hang silently
      if (this.workerStates[engine] === 'loading') {
        this.onStatus({ state: 'loading', pct: -1, message: 'Loading voice...' });
      }

      try {
        const ctx = this.ensureAudioBus();
        await this.ensureAudioResumed(ctx);
        if (mySeq !== this.playSeq) return;

        // Sentence-by-sentence streaming: synthesize & play Sentence 1 immediately while pipelining Sentence 2!
        let nextPromise = firstCached
          ? Promise.resolve(firstCached)
          : this.synthesizeNeuralBuffer(sentences[0], 'high', engine, voice, mySeq);

        for (let i = 0; i < sentences.length; i++) {
          if (mySeq !== this.playSeq) return;
          let buf;
          try {
            buf = await nextPromise;
          } catch (chunkErr) {
            // If an earlier shared worker job got cancelled while THIS playSeq is still current, re-run cleanly once
            if (chunkErr && chunkErr.message === '__CANCELLED__' && mySeq === this.playSeq) {
              buf = await this.synthesizeNeuralBuffer(sentences[i], 'high', engine, voice, mySeq);
            } else {
              throw chunkErr;
            }
          }
          if (mySeq !== this.playSeq) return;

          // Kick off next sentence synthesis BEFORE playing current sentence so they overlap in parallel!
          const hasMore = i + 1 < sentences.length;
          if (hasMore) {
            const nextKey = this.makeCacheKey(sentences[i + 1], synthSpeed, engine, voice);
            const nextCached = this.getCache(nextKey);
            nextPromise = nextCached
              ? Promise.resolve(nextCached)
              : this.synthesizeNeuralBuffer(sentences[i + 1], 'high', engine, voice, mySeq);
          }

          const ok = await this.playAudioBufferAsync(buf, mySeq, engine, hasMore);
          if (!ok) return;
        }

        if (mySeq === this.playSeq) {
          this.setSpeaking(false);
          if (onDone) onDone();
        }
        return;
      } catch (err) {
        if (err && err.message === '__CANCELLED__') return;
        if (mySeq !== this.playSeq) return;
        this.setSpeaking(false);
      }

      if (mySeq === this.playSeq) this.speakBrowser(clean, emotionKey, mySeq, onDone);
    };

    const waitMs = delayMs > 0 ? delayMs : (firstCached ? 0 : 25);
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
