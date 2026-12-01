// 临时验证 worker（同源，全部本地文件）。正式集成走 src/workers/asr-worker.js（Vite bundle）
self.onmessage = async (e) => {
  const d = e.data || {}
  try {
    if (d.cmd === 'init') {
      const { pipeline, env } = await import('/node_modules/@huggingface/transformers/dist/transformers.js')
      env.allowLocalModels = true
      env.useBrowserCache = false
      env.backends.onnx.wasm.wasmPaths = '/ort-wasm/'
      env.backends.onnx.wasm.numThreads = 1
      globalThis.__asr = await pipeline('automatic-speech-recognition', '/models/whisper', { dtype: 'q8', device: 'wasm' })
      self.postMessage({ ok: true, cmd: 'init' })
    } else if (d.cmd === 'transcribe') {
      const a = globalThis.__asr || (await import('/node_modules/@huggingface/transformers/dist/transformers.js')).then(({pipeline,env})=>{
        env.allowLocalModels = true; env.useBrowserCache = false
        env.backends.onnx.wasm.wasmPaths = '/ort-wasm/'; env.backends.onnx.wasm.numThreads = 1
        return pipeline('automatic-speech-recognition','/models/whisper',{dtype:'q8',device:'wasm'})
      })
      const r = await a(d.audio, {})
      self.postMessage({ ok: true, text: r.text || '', cmd: 'transcribe' })
    }
  } catch (err) {
    self.postMessage({ ok: false, err: (err && err.message) || String(err), cmd: d.cmd })
  }
}
