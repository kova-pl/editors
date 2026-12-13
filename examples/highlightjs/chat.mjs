import core from 'highlight.js/lib/core'
import { registerKovaHighlightJs } from '@kova-pl/highlight/highlightjs'

const hljs = core.newInstance()
registerKovaHighlightJs(hljs)

// Node SSR or browser. Supply the raw code body of a Kova fence.
export function renderKova(code) {
  return hljs.highlight(code, { language: 'kova' }).value
}

export function displayMessage(codeElement, code) {
  codeElement.className = 'hljs language-kova'
  codeElement.innerHTML = renderKova(code)
}
