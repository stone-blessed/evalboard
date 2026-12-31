// Dedicated Web Worker running Supertonic 3 (M5 default, 10 flow steps, speed 1.0, silence 0.22)
// natively in the browser via ONNX Runtime Web (WebGPU with WASM fallback) + Cache API persistence.

import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/ort.min.mjs';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
ort.env.wasm.numThreads = 1; // Single-threaded WASM works everywhere without COOP/COEP headers

const MODEL_BASES = [
  'https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/main',
  'https://huggingface.co/Supertone/supertonic-3/resolve/main'
];
const CACHE_NAME = 'skarp-supertonic3-v1';

const AVAILABLE_LANGS = new Set([
  'en', 'ko', 'ja', 'ar', 'bg', 'cs', 'da', 'de', 'el', 'es', 'et', 'fi',
  'fr', 'hi', 'hr', 'hu', 'id', 'it', 'lt', 'lv', 'nl', 'pl', 'pt', 'ro',
  'ru', 'sk', 'sl', 'sv', 'tr', 'uk', 'vi', 'na'
]);

class UnicodeProcessor {
  constructor(indexer) {
    this.indexer = indexer;
  }

  preprocessText(text, lang = 'en') {
    text = String(text || '').normalize('NFKD');
    const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu;
    text = text.replace(emojiPattern, '');

    const replacements = {
      '–': '-', '‑': '-', '—': '-', '_': ' ',
      '\u201C': '"', '\u201D': '"', '\u2018': "'", '\u2019': "'",
      '´': "'", '`': "'", '[': ' ', ']': ' ', '|': ' ', '/': ' ', '#': ' ', '→': ' ', '←': ' '
    };
    for (const [k, v] of Object.entries(replacements)) text = text.replaceAll(k, v);
    text = text.replace(/[♥☆♡©\\]/g, '');
    text = text.replaceAll('@', ' at ').replaceAll('e.g.,', 'for example, ').replaceAll('i.e.,', 'that is, ');
    text = text.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?').replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
    while (text.includes('""')) text = text.replace('""', '"');
    while (text.includes("''")) text = text.replace("''", "'");
    while (text.includes('``')) text = text.replace('``', '`');
    text = text.replace(/\s+/g, ' ').trim();
    if (text && !/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(text)) text += '.';
    const safeLang = AVAILABLE_LANGS.has(lang) ? lang : 'en';
    return `<${safeLang}>${text}</${safeLang}>`;
  }

  lengthToMask(lengths, maxLen = null) {
    const actualMaxLen = maxLen || Math.max(...lengths);
    return lengths.map(len => {
      const row = new Array(actualMaxLen).fill(0.0);
      for (let j = 0; j < Math.min(len, actualMaxLen); j++) row[j] = 1.0;
      return [row];
    });
  }

  call(textList, langList) {
    const processed = textList.map((t, i) => this.preprocessText(t, langList[i]));
    const lengths = processed.map(t => t.length);
    const maxLen = Math.max(...lengths);
    const textIds = processed.map(t => {
      const row = new Array(maxLen).fill(0);
      for (let j = 0; j < t.length; j++) {
        const cp = t.codePointAt(j);
        row[j] = (cp < this.indexer.length) ? this.indexer[cp] : -1;
      }
      return row;
    });
    return { textIds, textMask: this.lengthToMask(lengths, maxLen) };
  }
}

function chunkText(text, maxLen = 300) {
  const paragraphs = String(text || '').trim().split(/\n\s*\n+/).filter(p => p.trim());
  const chunks = [];
  for (let p of paragraphs) {
    p = p.trim();
    if (!p) continue;
    const sentences = p.split(/(?<!Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|Sr\.|Jr\.|etc\.|e\.g\.|i\.e\.|vs\.)(?<!\b[A-Z]\.)(?<=[.!?])\s+/);
    let cur = '';
    for (const s of sentences) {
      if (cur.length + s.length + 1 <= maxLen) cur += (cur ? ' ' : '') + s;
      else { if (cur) chunks.push(cur.trim()); cur = s; }
    }
    if (cur) chunks.push(cur.trim());
  }
  return chunks.length ? chunks : [String(text || '').trim()];
}

class Supertonic3TTS {
  constructor(cfgs, textProcessor, dpOrt, textEncOrt, vectorEstOrt, vocoderOrt) {
    this.cfgs = cfgs;
    this.textProcessor = textProcessor;
    this.dpOrt = dpOrt;
    this.textEncOrt = textEncOrt;
    this.vectorEstOrt = vectorEstOrt;
    this.vocoderOrt = vocoderOrt;
    this.sampleRate = cfgs.ae.sample_rate;
  }

  sampleNoisyLatent(duration) {
    const bsz = duration.length;
    const maxDur = Math.max(...duration);
    const chunkSize = this.cfgs.ae.base_chunk_size * this.cfgs.ttl.chunk_compress_factor;
    const wavLenMax = Math.floor(maxDur * this.sampleRate);
    const wavLengths = duration.map(d => Math.floor(d * this.sampleRate));
    const latentLen = Math.max(1, Math.floor((wavLenMax + chunkSize - 1) / chunkSize));
    const latentDimVal = this.cfgs.ttl.latent_dim * this.cfgs.ttl.chunk_compress_factor;

    const latentLengths = wavLengths.map(len => Math.max(1, Math.floor((len + chunkSize - 1) / chunkSize)));
    const latentMaskFlat = new Float32Array(bsz * latentLen);
    const xtFlat = new Float32Array(bsz * latentDimVal * latentLen);

    for (let b = 0; b < bsz; b++) {
      const validLen = Math.min(latentLengths[b], latentLen);
      for (let t = 0; t < validLen; t++) latentMaskFlat[b * latentLen + t] = 1.0;
      for (let d = 0; d < latentDimVal; d++) {
        const rowOff = (b * latentDimVal + d) * latentLen;
        for (let t = 0; t < validLen; t++) {
          const u1 = Math.max(0.0001, Math.random());
          const u2 = Math.random();
          xtFlat[rowOff + t] = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        }
      }
    }

    return {
      xtFlat,
      xtShape: [bsz, latentDimVal, latentLen],
      latentMaskTensor: new ort.Tensor('float32', latentMaskFlat, [bsz, 1, latentLen])
    };
  }

  async inferChunk(text, lang, style, totalStep = 10, speed = 1.0) {
    const bsz = 1;
    const { textIds, textMask } = this.textProcessor.call([text], [lang]);
    const textIdsTensor = new ort.Tensor('int64', new BigInt64Array(textIds[0].map(x => BigInt(x))), [bsz, textIds[0].length]);
    const textMaskTensor = new ort.Tensor('float32', new Float32Array(textMask[0][0]), [bsz, 1, textMask[0][0].length]);

    const dpOut = await this.dpOrt.run({
      text_ids: textIdsTensor,
      style_dp: style.dp,
      text_mask: textMaskTensor
    });
    const duration = Array.from(dpOut.duration.data).map(d => d / speed);

    const encOut = await this.textEncOrt.run({
      text_ids: textIdsTensor,
      style_ttl: style.ttl,
      text_mask: textMaskTensor
    });
    const textEmb = encOut.text_emb;

    let { xtFlat, xtShape, latentMaskTensor } = this.sampleNoisyLatent(duration);
    const totalStepTensor = new ort.Tensor('float32', new Float32Array([totalStep]), [bsz]);

    for (let step = 0; step < totalStep; step++) {
      const vecOut = await this.vectorEstOrt.run({
        noisy_latent: new ort.Tensor('float32', xtFlat, xtShape),
        text_emb: textEmb,
        style_ttl: style.ttl,
        latent_mask: latentMaskTensor,
        text_mask: textMaskTensor,
        current_step: new ort.Tensor('float32', new Float32Array([step]), [bsz]),
        total_step: totalStepTensor
      });
      xtFlat = new Float32Array(vecOut.denoised_latent.data);
    }

    const vocOut = await this.vocoderOrt.run({
      latent: new ort.Tensor('float32', xtFlat, xtShape)
    });
    return new Float32Array(vocOut.wav_tts.data);
  }

  async synthesize(text, style, { lang = 'en', totalStep = 10, speed = 1.0, silenceDuration = 0.22 } = {}) {
    const chunks = chunkText(text, 300);
    const parts = [];
    let totalLen = 0;
    const silenceLen = Math.floor(silenceDuration * this.sampleRate);

    for (let i = 0; i < chunks.length; i++) {
      const wav = await this.inferChunk(chunks[i], lang, style, totalStep, speed);
      if (i > 0 && silenceLen > 0) {
        parts.push(new Float32Array(silenceLen));
        totalLen += silenceLen;
      }
      parts.push(wav);
      totalLen += wav.length;
    }

    if (parts.length === 1) return parts[0];
    const out = new Float32Array(totalLen);
    let offset = 0;
    for (const p of parts) { out.set(p, offset); offset += p.length; }
    return out;
  }
}

// ---------- Cached Fetching with Byte-Level Download Progress ----------
let resolvedBase = MODEL_BASES[0];

async function fetchCachedArrayBuffer(relPath, onBytes = null) {
  let cache = null;
  try {
    if (typeof caches !== 'undefined') cache = await caches.open(CACHE_NAME);
  } catch (e) {}

  // Try cache first
  if (cache) {
    for (const base of MODEL_BASES) {
      const url = `${base}/${relPath}`;
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        const buf = await hit.arrayBuffer();
        if (onBytes) onBytes(buf.byteLength, buf.byteLength);
        resolvedBase = base;
        return buf;
      }
    }
  }

  // Network fetch with fallback mirror
  let lastErr = null;
  for (const base of [resolvedBase, ...MODEL_BASES.filter(b => b !== resolvedBase)]) {
    const url = `${base}/${relPath}`;
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${relPath}`);
      const contentLen = parseInt(res.headers.get('content-length') || '0', 10) || 0;

      let buf;
      if (res.body && onBytes) {
        const reader = res.body.getReader();
        const chunks = [];
        let loaded = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          loaded += value.byteLength;
          onBytes(loaded, contentLen || loaded);
        }
        const merged = new Uint8Array(loaded);
        let pos = 0;
        for (const c of chunks) { merged.set(c, pos); pos += c.byteLength; }
        buf = merged.buffer;
      } else {
        buf = await res.arrayBuffer();
        if (onBytes) onBytes(buf.byteLength, buf.byteLength);
      }

      resolvedBase = base;
      if (cache) {
        try {
          await cache.put(url, new Response(buf.slice(0), { headers: { 'Content-Type': 'application/octet-stream' } }));
        } catch (e) {}
      }
      return buf;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(`Failed to fetch ${relPath}`);
}

async function fetchCachedJson(relPath) {
  const buf = await fetchCachedArrayBuffer(relPath);
  return JSON.parse(new TextDecoder().decode(buf));
}

// ---------- Worker State (Priority Queue: active speech preempts stale speech & prefetch!) ----------
let ttsEngine = null;
let loadingPromise = null;
const styleCache = new Map();
let pendingPriorityJob = null;
let prefetchQueue = [];
let workerBusy = false;

async function drainSynthQueue() {
  if (workerBusy) return;
  workerBusy = true;
  try {
    while (pendingPriorityJob || prefetchQueue.length > 0) {
      // Always pick the latest user-requested speech job first; drop superseded speech jobs immediately
      const job = pendingPriorityJob || prefetchQueue.shift();
      if (job === pendingPriorityJob) pendingPriorityJob = null;
      if (!job) continue;

      try {
        const tts = await ensureLoaded();
        // If a newer priority job arrived while waiting for model load, skip this stale job!
        if (pendingPriorityJob && job.priority === 'high' && pendingPriorityJob.id !== job.id) {
          self.postMessage({ type: 'cancelled', id: job.id });
          continue;
        }
        const cleanText = String(job.text || '').trim();
        if (!cleanText) {
          self.postMessage({ type: 'error', id: job.id, message: 'Empty text' });
          continue;
        }
        const style = await getVoiceStyle(job.voice);
        const samples = await tts.synthesize(cleanText, style, {
          lang: 'en',
          totalStep: job.steps,
          speed: job.speed,
          silenceDuration: job.silenceDuration
        });
        self.postMessage({ type: 'audio', id: job.id, samples, sampleRate: tts.sampleRate }, [samples.buffer]);
      } catch (err) {
        self.postMessage({ type: 'error', id: job.id, message: err.message || 'Synthesis failed' });
      }
    }
  } finally {
    workerBusy = false;
  }
}

async function getVoiceStyle(voiceName = 'M5') {
  const safeVoice = /^[MF][1-5]$/.test(voiceName) ? voiceName : 'M5';
  if (styleCache.has(safeVoice)) return styleCache.get(safeVoice);
  const vs = await fetchCachedJson(`voice_styles/${safeVoice}.json`);
  const ttlFlat = new Float32Array(vs.style_ttl.data.flat(Infinity));
  const dpFlat = new Float32Array(vs.style_dp.data.flat(Infinity));
  const style = {
    ttl: new ort.Tensor('float32', ttlFlat, vs.style_ttl.dims),
    dp: new ort.Tensor('float32', dpFlat, vs.style_dp.dims)
  };
  styleCache.set(safeVoice, style);
  return style;
}

async function ensureLoaded() {
  if (ttsEngine) return ttsEngine;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    self.postMessage({ type: 'status', state: 'loading', pct: 2, message: 'Loading coach voice...' });
    const [cfgs, indexer] = await Promise.all([
      fetchCachedJson('onnx/tts.json'),
      fetchCachedJson('onnx/unicode_indexer.json')
    ]);

    const files = [
      { key: 'dp',  rel: 'onnx/duration_predictor.onnx', approxMB: 4 },
      { key: 'enc', rel: 'onnx/text_encoder.onnx',       approxMB: 37 },
      { key: 'vec', rel: 'onnx/vector_estimator.onnx',   approxMB: 79 },
      { key: 'voc', rel: 'onnx/vocoder.onnx',            approxMB: 26 }
    ];
    const progressByFile = new Map(files.map(f => [f.key, { loaded: 0, total: f.approxMB * 1024 * 1024 }]));
    const reportPct = () => {
      let l = 0, t = 0;
      for (const v of progressByFile.values()) { l += v.loaded; t += v.total; }
      const pct = Math.min(96, Math.max(4, Math.round((l / Math.max(1, t)) * 96)));
      self.postMessage({ type: 'status', state: 'loading', pct, message: `Loading coach voice (${pct}%)...` });
    };

    const buffers = {};
    for (const f of files) {
      buffers[f.key] = await fetchCachedArrayBuffer(f.rel, (loaded, total) => {
        progressByFile.set(f.key, { loaded, total: total || progressByFile.get(f.key).total });
        reportPct();
      });
    }

    self.postMessage({ type: 'status', state: 'loading', pct: 98, message: 'Preparing coach voice...' });
    const hasWebGpu = typeof navigator !== 'undefined' && !!navigator.gpu;
    let sessions = null;
    let provider = 'wasm';

    if (hasWebGpu) {
      try {
        const opts = { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' };
        sessions = await Promise.all([
          ort.InferenceSession.create(buffers.dp, opts),
          ort.InferenceSession.create(buffers.enc, opts),
          ort.InferenceSession.create(buffers.vec, opts),
          ort.InferenceSession.create(buffers.voc, opts)
        ]);
        provider = 'webgpu';
      } catch (gpuErr) {
        sessions = null;
      }
    }

    if (!sessions) {
      const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      sessions = await Promise.all([
        ort.InferenceSession.create(buffers.dp, opts),
        ort.InferenceSession.create(buffers.enc, opts),
        ort.InferenceSession.create(buffers.vec, opts),
        ort.InferenceSession.create(buffers.voc, opts)
      ]);
      provider = 'wasm';
    }

    await getVoiceStyle('M5');
    ttsEngine = new Supertonic3TTS(cfgs, new UnicodeProcessor(indexer), sessions[0], sessions[1], sessions[2], sessions[3]);
    self.postMessage({
      type: 'status',
      state: 'ready',
      pct: 100,
      provider,
      message: 'Coach voice ready'
    });
    return ttsEngine;
  })().catch((err) => {
    loadingPromise = null;
    self.postMessage({ type: 'status', state: 'error', message: err.message || 'Voice load failed' });
    throw err;
  });

  return loadingPromise;
}

self.onmessage = (ev) => {
  const msg = ev.data || {};
  if (msg.type === 'init') {
    ensureLoaded().catch(() => {});
    return;
  }

  if (msg.type === 'synth') {
    const {
      id,
      text,
      voice = 'M5',
      speed = 1.0,
      steps = 10,
      silenceDuration = 0.22,
      priority = 'high'
    } = msg;

    const job = { id, text, voice, speed, steps, silenceDuration, priority };
    if (priority === 'high') {
      // Cancel any superseded queued high-priority job so rapid arrow-key scrubbing stays instant!
      if (pendingPriorityJob) {
        self.postMessage({ type: 'cancelled', id: pendingPriorityJob.id });
      }
      pendingPriorityJob = job;
      // Clear stale prefetches when user jumps to a new move
      while (prefetchQueue.length > 0) {
        const dropped = prefetchQueue.shift();
        self.postMessage({ type: 'cancelled', id: dropped.id });
      }
    } else {
      // Bound background prefetch queue to 3 items max
      if (prefetchQueue.length >= 3) {
        const dropped = prefetchQueue.shift();
        self.postMessage({ type: 'cancelled', id: dropped.id });
      }
      prefetchQueue.push(job);
    }
    drainSynthQueue();
  }
};
