// On-device recitation checking. The speech model runs on the phone itself:
// the recording is never uploaded anywhere.
import { TextCTCDecoder, detectSpeech, judgeAttempt, type AttemptResult } from '@tilawi/quran-asr';

// Tilawi FastConformer (CC BY 4.0), pinned to an exact revision.
const REV = 'e9448a0e84f3adb64c28b7a8db501dd8e0e59a84';
const BASE = `https://huggingface.co/muhdur/tilawi-fastconformer-quran/resolve/${REV}/`;
const MODEL_FILE = 'fastconformer_full_mixed.onnx';
const VOCAB_FILE = 'vocab.json';
export const MODEL_BYTES = 88307366;
const BLANK_ID = 1024;
const RATE = 16000;

// --- Storage (IndexedDB, so the model is downloaded only once) ---------------

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ebtihal-asr', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key: string): Promise<ArrayBuffer | undefined> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction('files').objectStore('files').get(key);
    req.onsuccess = () => resolve(req.result as ArrayBuffer | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, value: ArrayBuffer): Promise<void> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('files', 'readwrite');
    tx.objectStore('files').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const key = (file: string) => `${REV}/${file}`;

export async function isModelStored(): Promise<boolean> {
  try {
    const d = await db();
    return await new Promise((resolve) => {
      const req = d.transaction('files').objectStore('files').count(key(MODEL_FILE));
      req.onsuccess = () => resolve(req.result > 0);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function download(file: string, total: number, onProgress?: (fraction: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(BASE + file);
  if (!res.ok || !res.body) throw new Error(`download failed (${res.status})`);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(Math.min(1, got / total));
  }
  const out = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out.buffer;
}

async function getFile(file: string, total: number, onProgress?: (fraction: number) => void): Promise<ArrayBuffer> {
  const stored = await idbGet(key(file)).catch(() => undefined);
  if (stored) return stored;
  const data = await download(file, total, onProgress);
  if (file === MODEL_FILE && data.byteLength !== MODEL_BYTES) throw new Error('model download incomplete');
  await idbPut(key(file), data).catch(() => undefined); // still usable this session if storage is full
  return data;
}

// --- Model -------------------------------------------------------------------

let worker: Worker | null = null;
let decoder: TextCTCDecoder | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();

function call<T>(message: object, transfer: Transferable[] = []): Promise<T> {
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, ...message }, transfer);
  });
}

/** Downloads the model on first use (about 88 MB), then loads it. Safe to call repeatedly. */
export function prepareModel(onProgress?: (fraction: number) => void): Promise<void> {
  navigator.storage?.persist?.().catch(() => undefined);
  if (!ready) {
    ready = (async () => {
      const vocab = JSON.parse(new TextDecoder().decode(await getFile(VOCAB_FILE, 21062)));
      const model = await getFile(MODEL_FILE, MODEL_BYTES, onProgress);
      decoder = new TextCTCDecoder(vocab, BLANK_ID);
      worker = new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent) => {
        const p = pending.get(e.data.id);
        if (!p) return;
        pending.delete(e.data.id);
        if (e.data.ok) p.resolve(e.data);
        else p.reject(new Error(e.data.error));
      };
      worker.onerror = (e) => {
        pending.forEach((p) => p.reject(new Error(e.message || 'worker error')));
        pending.clear();
      };
      // The stored copy stays in IndexedDB; the worker gets its own copy.
      const copy = model.slice(0);
      await call({ type: 'load', model: copy }, [copy]);
    })();
    ready.catch(() => {
      ready = null;
      worker?.terminate();
      worker = null;
    });
  }
  return ready;
}

async function transcribeWindow(audio: Float32Array): Promise<string> {
  const r = await call<{ logprobs: Float32Array; timeSteps: number; vocabSize: number }>({ type: 'run', audio }, []);
  return decoder!.decode(r.logprobs, r.timeSteps, r.vocabSize).text;
}

const MAX_WINDOW = 30 * RATE;
const MIN_WINDOW = 14 * RATE;

/** Finds the quietest moment between `from` and `to`, so long recordings are cut at a pause, not mid word. */
function quietestPoint(pcm: Float32Array, from: number, to: number): number {
  const frame = Math.floor(RATE * 0.2);
  let best = to;
  let bestEnergy = Infinity;
  for (let at = from; at + frame <= to; at += Math.floor(frame / 2)) {
    let e = 0;
    for (let i = at; i < at + frame; i++) e += pcm[i] * pcm[i];
    if (e < bestEnergy) {
      bestEnergy = e;
      best = at + Math.floor(frame / 2);
    }
  }
  return best;
}

/** Turns a 16 kHz mono recording into the words that were heard. */
export async function transcribe(pcm: Float32Array): Promise<string> {
  await prepareModel();
  const parts: string[] = [];
  let start = 0;
  while (pcm.length - start > MAX_WINDOW) {
    const cut = quietestPoint(pcm, start + MIN_WINDOW, start + MAX_WINDOW);
    parts.push(await transcribeWindow(pcm.slice(start, cut)));
    start = cut;
  }
  parts.push(await transcribeWindow(pcm.slice(start)));
  return parts.filter(Boolean).join(' ');
}

// --- Judging -----------------------------------------------------------------

export interface CheckResult {
  heard: string;
  silent: boolean;
  attempt: AttemptResult | null;
}

const PLAIN_TANWEEN: Record<string, string> = { '\u08F0': '\u064B', '\u08F1': '\u064C', '\u08F2': '\u064D' };
const strip = (s: string) => s.replace(/[^ء-يٱ-ۓ]/g, '').replace(/[ٱأإآ]/g, 'ا');
const BASMALA_WORDS = ['بسم', 'الله', 'الرحمن', 'الرحيم'];
const ISTIADHA_WORDS = ['اعوذ', 'بالله', 'من', 'الشيطان', 'الرجيم'];

function dropOpening(heard: string[], opening: string[]): string[] {
  if (heard.length < opening.length) return heard;
  const same = opening.every((w, i) => strip(heard[i]) === w);
  return same ? heard.slice(opening.length) : heard;
}

/**
 * Makes the heard words line up with how the mushaf writes them.
 * The mushaf joins the calling particle to the next word (one word for "ya ayyuha"), while the
 * model hears two words. Stray single letters picked up from breaths or noise are dropped.
 */
function tidyHeard(heard: string[], expected: string[]): string[] {
  const exp = expected.map(strip);
  const separateYa = exp.includes('يا');
  const singleLetters = exp.some((w) => w.length === 1);
  const out: string[] = [];
  for (let i = 0; i < heard.length; i++) {
    const w = strip(heard[i]);
    if (w.length === 0) continue;
    if (w.length === 1 && !singleLetters) continue;
    if (w === 'يا' && !separateYa && i + 1 < heard.length) {
      out.push(heard[i] + heard[i + 1]);
      i++;
      continue;
    }
    out.push(heard[i]);
  }
  return out;
}

/**
 * Compares a recording with the ayahs the reader meant to recite.
 * `ayahs` are the expected ayah texts in order. The Quran text itself is never changed.
 */
export async function checkRecitation(pcm: Float32Array, ayahs: string[]): Promise<CheckResult> {
  if (!detectSpeech(pcm)) return { heard: '', silent: true, attempt: null };
  const heard = await transcribe(pcm);
  let heardWords = heard.split(/\s+/).filter(Boolean);
  const expected: string[] = [];
  const boundaries = new Set<number>();
  for (const a of ayahs) {
    if (expected.length) boundaries.add(expected.length);
    // The judge does not know the open tanween marks, so it gets the common ones.
    expected.push(...a.replace(/[\u08F0-\u08F2]/g, (c) => PLAIN_TANWEEN[c]).split(/\s+/).filter(Boolean));
  }
  // Seeking refuge and the basmala before the ayah are not mistakes.
  const startsWithBasmala = BASMALA_WORDS.every((w, i) => strip(expected[i] ?? '') === w);
  heardWords = dropOpening(heardWords, ISTIADHA_WORDS);
  if (!startsWithBasmala) heardWords = dropOpening(heardWords, BASMALA_WORDS);
  heardWords = tidyHeard(heardWords, expected);
  if (heardWords.length === 0) return { heard, silent: true, attempt: null };
  return { heard, silent: false, attempt: judgeAttempt(expected, heardWords, { verseBoundaries: boundaries }) };
}

// --- Recording ---------------------------------------------------------------

/** Mixes to mono and resamples to 16 kHz. */
export function toPcm16k(buffer: AudioBuffer): Float32Array {
  const n = buffer.length;
  const mono = new Float32Array(n);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < n; i++) mono[i] += d[i] / buffer.numberOfChannels;
  }
  const ratio = buffer.sampleRate / RATE;
  if (ratio === 1) return mono;
  const out = new Float32Array(Math.floor(n / ratio));
  for (let i = 0; i < out.length; i++) {
    // Average the source samples that fall in this output sample (simple anti-aliasing).
    const a = Math.floor(i * ratio);
    const b = Math.min(n, Math.max(a + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = a; j < b; j++) sum += mono[j];
    out[i] = sum / (b - a);
  }
  return out;
}

export async function decodeToPcm(data: ArrayBuffer): Promise<Float32Array> {
  const Ctx: typeof AudioContext = window.AudioContext ?? (window as any).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const buffer = await ctx.decodeAudioData(data);
    return toPcm16k(buffer);
  } finally {
    ctx.close().catch(() => undefined);
  }
}

export interface Recording {
  stop(): Promise<Float32Array>;
  cancel(): void;
}

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
  });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.start();
  const release = () => stream.getTracks().forEach((t) => t.stop());
  return {
    stop: () =>
      new Promise<Float32Array>((resolve, reject) => {
        recorder.onstop = async () => {
          release();
          try {
            const blob = new Blob(chunks, { type: recorder.mimeType });
            resolve(await decodeToPcm(await blob.arrayBuffer()));
          } catch (e) {
            reject(e as Error);
          }
        };
        recorder.stop();
      }),
    cancel: () => {
      recorder.onstop = null;
      if (recorder.state !== 'inactive') recorder.stop();
      release();
    },
  };
}
