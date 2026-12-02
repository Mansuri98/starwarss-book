/// <reference lib="webworker" />
// Runs the recitation model off the main thread so the screen stays responsive.
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href };
// Threads need a cross-origin isolated page, which ordinary static hosting does not provide.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

let session: ort.InferenceSession | null = null;

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data as { id: number; type: 'load'; model: ArrayBuffer } | { id: number; type: 'run'; audio: Float32Array };
  try {
    if (msg.type === 'load') {
      session = await ort.InferenceSession.create(new Uint8Array(msg.model), {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
      self.postMessage({ id: msg.id, ok: true });
      return;
    }
    if (!session) throw new Error('model not loaded');
    const feeds: Record<string, ort.Tensor> = {
      audio_signal: new ort.Tensor('float32', msg.audio, [1, msg.audio.length]),
      length: new ort.Tensor('int64', BigInt64Array.from([BigInt(msg.audio.length)]), [1]),
    };
    const out = await session.run(feeds);
    const t = out[session.outputNames[0]];
    const logprobs = t.data as Float32Array;
    const [, timeSteps, vocabSize] = t.dims;
    self.postMessage({ id: msg.id, ok: true, logprobs, timeSteps, vocabSize }, [logprobs.buffer]);
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: String((err as Error)?.message ?? err) });
  }
};
