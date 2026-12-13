# Kova with highlight.js core

Install `highlight.js` and `@kova-pl/highlight`. See chat.mjs for core
registration on a private instance. To opt into a historical alias, pass
`{ aliases: ['keel'] }` as the second registration argument. Use explicit
language selection. Auto-detection is disabled and modes have zero relevance.

## Node chat rendering

```js
import { renderKova } from './chat.mjs'
const reply = '<pre><code class="hljs language-kova">' +
  renderKova('fn run() {}') + '</code></pre>'
```

## Browser chat rendering with a bundler

```js
import 'highlight.js/styles/github.css'
import { displayMessage } from './chat.mjs'
displayMessage(document.querySelector('pre code'), 'fn run() {}')
```

## markdown-it

```js
import MarkdownIt from 'markdown-it'
import { renderKova } from './chat.mjs'

const md = new MarkdownIt({
  highlight: (code, lang) => lang === 'kova' ? renderKova(code) : ''
})
console.log(md.render('~~~kova\nfn run() {}\n~~~'))
```

## rehype-highlight

```js
import { rehype } from 'rehype'
import rehypeHighlight from 'rehype-highlight'
import { kovaHighlightJs } from '@kova-pl/highlight/highlightjs'

const processor = rehype().data('settings', { fragment: true })
  .use(rehypeHighlight, { languages: { kova: kovaHighlightJs }, detect: false })
console.log(String(await processor.process(
  '<pre><code class="language-kova">fn run() {}</code></pre>'
)))
```
