import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fixtures, load, unsafeText } from './web.mjs'

const core = load('highlight.js/lib/core')
const path = '@kova-pl/highlight/highlightjs'
const { registerKovaHighlightJs, kovaHighlightJs } = load(path)
const hljs = core.newInstance()
hljs.debugMode()
registerKovaHighlightJs(hljs)
const highlight = code => hljs.highlight(code, { language: 'kova' })

test('core registration is local, explicit and idempotent', () => {
  assert.deepEqual(core.listLanguages(), [])
  const language = hljs.getLanguage('kova')
  assert.ok(language)
  assert.equal(hljs.getLanguage('keel'), undefined)
  registerKovaHighlightJs(hljs, { aliases: ['keel'] })
  assert.equal(hljs.getLanguage('keel'), language)
  assert.equal(hljs.getLanguage('kova'), language)
  assert.equal(hljs.highlightAuto('fn run() {}').language, undefined)
  const isolated = core.newInstance()
  isolated.registerLanguage('kova', kovaHighlightJs)
  assert.equal(isolated.highlight('fn run()', { language: 'kova' }).value, highlight('fn run()').value)
})

test('standalone CJS adapter including shared rules stays below 16 KiB without an engine', () => {
  const bundle = readFileSync(load.resolve(path))
  assert.ok(bundle.length < 16 * 1024, String(bundle.length))
  assert.doesNotMatch(bundle.toString(), /require\(['"]highlight\.js/)
})

function restore(html) {
  return html.replace(/<\/?span[^>]*>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&')
}

for (const { source, file } of fixtures) {
  test('highlight.js ' + file, () => {
    const result = highlight(source)
    assert.equal(result.language, 'kova')
    assert.equal(result.relevance, 0)
    assert.equal(restore(result.value), source)
    assert.match(result.value, /hljs-keyword/)
  })
}

test('escaping, interpolation, nested modes and recovery', () => {
  assert.match(highlight(unsafeText).value, /&lt;script&gt;&amp;&quot;&#x27;&lt;\/script&gt; 你好 🦀/)
  const html = fixtures.map(({ source }) => highlight(source).value).join('\n')
  for (const sample of ['meta">@derive', 'type">u64', 'title function_">render_point',
    'symbol">:.2f', 'symbol">:.1f', 'symbol">:?', 'number">0xFF_AAu32',
    'comment documentation_">///', 'comment">/* inner */</span> still outer */</span>',
    'keyword">let</span> recovered', 'still inside\n</span>']) {
    assert.ok(html.includes(sample), sample)
  }
})

test('64 KiB highlight.js baseline', t => {
  const input = 'fn run() { /* a /* b */ c */ return f"{x:.2f}" }\n'.repeat(1500).slice(0, 65536)
  const start = performance.now()
  const { value } = highlight(input)
  const elapsed = performance.now() - start
  t.diagnostic(elapsed.toFixed(1) + ' ms')
  assert.equal(restore(value), input)
  assert.ok(elapsed < 5000)
})
