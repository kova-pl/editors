import assert from 'node:assert/strict'
import test from 'node:test'
import { fixtures, load, unsafeText } from './web.mjs'

const Prism = load('prismjs')
const before = Prism.languages.kova
const { registerKovaPrism, kovaPrismGrammar } = load('@kova-pl/highlight/prism')
assert.equal(Prism.languages.kova, before)

test('Prism registration is explicit, stable and local to the host', () => {
  registerKovaPrism(Prism)
  registerKovaPrism(Prism)
  assert.equal(Prism.languages.kova, kovaPrismGrammar)
  assert.equal(Prism.languages.keel, undefined)
  const host = { languages: {} }
  registerKovaPrism(host, { aliases: ['keel'] })
  assert.equal(host.languages.keel, kovaPrismGrammar)
})

for (const { file, source, expected } of fixtures) {
  test('Prism probes and restoration ' + file, () => {
    const categories = []
    function restore(content, type) {
      if (typeof content === 'string') {
        for (let i = 0; i < content.length; i++) categories.push(type)
        return content
      }
      if (Array.isArray(content)) return content.map(item => restore(item, type)).join('')
      return restore(content.content, content.type === 'function' ? 'identifier' : content.type)
    }
    assert.equal(restore(Prism.tokenize(source, kovaPrismGrammar)), source)
    for (const [line, column, text, category] of expected) {
      const offset = source.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0) + column
      assert.equal(source.slice(offset, offset + text.length), text)
      for (let i = 0; i < text.length; i++) {
        assert.equal(categories[offset + i], category, file + ':' + line + ' ' + text)
      }
    }
  })
}

const highlight = code => Prism.highlight(code, kovaPrismGrammar, 'kova')
test('Prism escapes HTML and respects comment and string boundaries', () => {
  assert.match(highlight(unsafeText), /&lt;script>&amp;"'&lt;\/script> 你好 🦀/)
  assert.match(highlight('"//" fn foo()'), /token function identifier">foo/)
  assert.match(highlight('/* a /* b /* c /* d */ c */ b */ a */ fn'), /a \*\/<\/span> <span class="token declaration keyword">fn/)
})

test('Prism 64 KiB adversarial inputs', () => {
  for (const unit of ['/*', 'f"{', '\\', '/* ** */', '{', '1_']) {
    const input = unit.repeat(Math.ceil(65536 / unit.length)).slice(0, 65536)
    const start = performance.now()
    assert.ok(highlight(input).length >= input.length)
    assert.ok(performance.now() - start < 5000, unit)
  }
})

test('Prism keeps namespace operators separate from interpolation formats', () => {
  for (const suffix of ['', ':04x']) {
    const html = highlight('f"{Foo::x' + suffix + '}"')
    assert.match(html, /class="token operator">::<\/span><span class="token identifier">x<\/span>/)
    assert.equal(html.includes('class="token format symbol"'), Boolean(suffix))
  }
})
