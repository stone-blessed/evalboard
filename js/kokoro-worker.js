// Dedicated Web Worker running Kokoro-82M (StyleTTS 2 ONNX, Apache 2.0)
// Auto-selects WebGPU (fp16/fp32, ~150-450ms/sentence) with validated non-NaN fallback to WASM q8 (~86MB).
// Includes priority preemption and clean sentence-level synthesis for snappy playback.

import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

let ttsEngine = null;
let loadingPromise = null;
let activeBackend = 'wasm';
let pendingPriorityJob = null;
let prefetchQueue = [];
let workerBusy = false;

function hasValidAudio(samples) {
  if (!samples || samples.length < 400) return false;
  let peak = 0;
  for (let i = 0; i < samples.length; i += 16) {
    const v = samples[i];
    if (!Number.isFinite(v)) return false;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  return peak > 0.005;
}

async function detectCandidates() {
  const candidates = [];
  if (typeof navigator !== 'undefined' && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        // Use fp32 on WebGPU: avoids known fp16 ISTFTNet vocoder NaN overflows while running ~10x faster than WASM
        candidates.push({ device: 'webgpu', dtype: 'fp32', label: 'WebGPU FP32' });
      }
    } catch (e) {}
  }
  // Always keep WASM q8 (~92MB) as universal reliable fallback
  candidates.push({ device: 'wasm', dtype: 'q8', label: 'WASM Q8' });
  return candidates;
}

async function loadCandidate(cand) {
  const fileTotals = new Map();
  const fileLoaded = new Map();
  let lastPct = -1;

  const tts = await KokoroTTS.from_pretrained(MODEL_ID, {
    dtype: cand.dtype,
    device: cand.device,
    progress_callback: (info) => {
      if (!info || !info.file) return;
      if (info.status === 'progress' || info.status === 'done') {
        if (Number.isFinite(info.total) && info.total > 0) fileTotals.set(info.file, info.total);
        if (info.status === 'done') {
          const t = fileTotals.get(info.file) || info.loaded || 0;
          if (t > 0) fileLoaded.set(info.file, t);
        } else if (Number.isFinite(info.loaded)) {
          fileLoaded.set(info.file, info.loaded);
        }
        let tot = 0, got = 0;
        for (const [k, v] of fileTotals.entries()) {
          tot += v;
          got += Math.min(v, fileLoaded.get(k) || 0);
        }
        const pct = tot > 0 ? Math.min(99, Math.round((got / tot) * 100)) : 0;
        if (pct !== lastPct) {
          lastPct = pct;
          self.postMessage({ type: 'status', state: 'loading', pct, message: `Loading studio voice ${pct}%...` });
        }
      }
    }
  });

  // Warmup + sanity check: verifies WebGPU fp16 produces clean non-NaN audio AND pre-compiles shaders!
  const warm = await tts.generate('Ready.', { voice: 'am_fenrir', speed: 1.0 });
  const warmSamples = warm?.audio instanceof Float32Array ? warm.audio : new Float32Array(warm?.audio || []);
  if (!hasValidAudio(warmSamples)) {
    throw new Error(`${cand.label} produced invalid audio`);
  }
  return tts;
}

async function ensureLoaded() {
  if (ttsEngine) return ttsEngine;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    self.postMessage({ type: 'status', state: 'loading', pct: 0, message: 'Loading studio voice...' });
    const candidates = await detectCandidates();
    let lastErr = null;
    for (const cand of candidates) {
      try {
        const tts = await loadCandidate(cand);
        ttsEngine = tts;
        activeBackend = `${cand.device}:${cand.dtype}`;
        self.postMessage({ type: 'status', state: 'ready', pct: 100, backend: activeBackend, message: 'Studio voice ready' });
        return tts;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Unable to initialize Kokoro voice');
  })().catch((err) => {
    loadingPromise = null;
    self.postMessage({ type: 'status', state: 'error', pct: 0, message: err?.message || 'Voice load failed' });
    throw err;
  });

  return loadingPromise;
}

async function drainSynthQueue() {
  if (workerBusy) return;
  workerBusy = true;
  try {
    while (pendingPriorityJob || prefetchQueue.length > 0) {
      const job = pendingPriorityJob || prefetchQueue.shift();
      if (job === pendingPriorityJob) pendingPriorityJob = null;
      if (!job) continue;

      try {
        const tts = await ensureLoaded();
        if (pendingPriorityJob && job.priority === 'high' && pendingPriorityJob.id !== job.id) {
          self.postMessage({ type: 'cancelled', id: job.id });
          continue;
        }
        // If a high-priority user request arrived while we were waiting on load, defer this prefetch!
        if (pendingPriorityJob && job.priority === 'low') {
          prefetchQueue.unshift(job);
          continue;
        }

        const cleanText = String(job.text || '').trim();
        if (!cleanText) {
          self.postMessage({ type: 'error', id: job.id, message: 'Empty text' });
          continue;
        }

        const t0 = performance.now();
        const rawAudio = await tts.generate(cleanText, {
          voice: job.voice || 'am_fenrir',
          speed: Number(job.speed) || 1.0
        });
        const synthMs = Math.round(performance.now() - t0);

        const samples = rawAudio?.audio instanceof Float32Array
          ? rawAudio.audio
          : new Float32Array(rawAudio?.audio || []);
        const sampleRate = rawAudio?.sampling_rate || 24000;

        if (!hasValidAudio(samples)) {
          self.postMessage({ type: 'error', id: job.id, message: 'Invalid audio generated' });
          continue;
        }

        self.postMessage(
          { type: 'audio', id: job.id, samples, sampleRate, synthMs, backend: activeBackend },
          [samples.buffer]
        );
      } catch (err) {
        self.postMessage({ type: 'error', id: job.id, message: err?.message || String(err) });
      }
    }
  } finally {
    workerBusy = false;
  }
}

self.onmessage = (ev) => {
  const msg = ev.data || {};
  if (msg.type === 'init') {
    ensureLoaded().catch(() => {});
  } else if (msg.type === 'synth') {
    const isHigh = msg.priority !== 'low';
    if (isHigh) {
      if (pendingPriorityJob) {
        self.postMessage({ type: 'cancelled', id: pendingPriorityJob.id });
      }
      // Drop queued low-priority prefetches immediately when user clicks a new line so high-priority runs next!
      while (prefetchQueue.length > 0) {
        const dropped = prefetchQueue.shift();
        if (dropped) self.postMessage({ type: 'cancelled', id: dropped.id });
      }
      pendingPriorityJob = msg;
    } else {
      if (prefetchQueue.length >= 3) {
        const dropped = prefetchQueue.shift();
        if (dropped) self.postMessage({ type: 'cancelled', id: dropped.id });
      }
      prefetchQueue.push(msg);
    }
    drainSynthQueue();
  }
};
