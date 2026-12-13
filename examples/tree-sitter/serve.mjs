import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const imports = JSON.stringify({ imports: { 'web-tree-sitter': '/web-tree-sitter.js' } })
const hash = createHash('sha256').update(imports).digest('base64')
const wasmPolicy = process.argv.includes('--block-wasm') ? '' : "'wasm-unsafe-eval'"
const csp = `default-src 'none'; script-src 'self' 'sha256-${hash}' ${wasmPolicy}; connect-src 'self'`
const dist = new URL('../../packages/highlight/dist/tree-sitter/', import.meta.url)
const files = new Map([
  ['/', ['text/html; charset=utf-8', `<!doctype html>
    <meta charset="utf-8">
    <title>Kova structured highlighting</title>
    <script type="importmap">${imports}</script>
    <script type="module" src="/browser.js"></script>
    <h1>Kova capture ranges</h1>
    <textarea aria-label="Kova source" rows="6" cols="65">fn greet() {
    let name = "你好 🦀"
    return f"Hello {name}"
}</textarea>
    <pre></pre>`]],
  ['/browser.js', ['text/javascript', readFileSync(new URL('./browser.js', import.meta.url))]],
  ['/index.js', ['text/javascript', readFileSync(new URL('index.js', dist))]],
  ['/kova.wasm', ['application/wasm', readFileSync(new URL('kova.wasm', dist))]],
  ['/web-tree-sitter.js', ['text/javascript', readFileSync(new URL(import.meta.resolve('web-tree-sitter')))]],
  ['/web-tree-sitter.wasm', ['application/wasm', readFileSync(new URL(import.meta.resolve('web-tree-sitter/web-tree-sitter.wasm')))]]
])

createServer((request, response) => {
  const file = files.get(request.url)
  if (!file) return response.writeHead(404).end()
  response.writeHead(200, { 'Content-Type': file[0], 'Content-Security-Policy': csp })
  response.end(file[1])
}).listen(8123, '127.0.0.1', () => console.log('Open http://127.0.0.1:8123'))
