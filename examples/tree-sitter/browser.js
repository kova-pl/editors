import { createKovaTreeSitterHighlighter, TreeSitterLoadError } from './index.js'

const source = document.querySelector('textarea')
const output = document.querySelector('pre')
try {
  const editor = await createKovaTreeSitterHighlighter({
    runtimeWasmUrl: '/web-tree-sitter.wasm',
    wasmUrl: '/kova.wasm'
  })
  function render() {
    editor.parse(source.value)
    output.textContent = editor.highlightRanges().map(({ start, end, capture }) =>
      `[${start}, ${end}) @${capture}  ${source.value.slice(start, end)}`
    ).join('\n')
  }
  source.addEventListener('input', render)
  window.addEventListener('pagehide', event => {
    if (!event.persisted) editor.dispose()
  })
  render()
} catch (error) {
  if (!(error instanceof TreeSitterLoadError)) throw error
  output.textContent = 'Highlighting unavailable. Plain text editing still works.'
}
