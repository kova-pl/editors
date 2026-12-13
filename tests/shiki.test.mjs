import assert from 'node:assert/strict'
import test from 'node:test'
import { fixtures, load, unsafeText } from './web.mjs'

const { scopes } = load('@kova-pl/highlight/spec')
const { createHighlighter } = await import(load.resolve('shiki'))
const MarkdownIt = load('markdown-it')
const { kovaShikiLanguage, createKovaShikiLanguage } = load('@kova-pl/highlight/shiki')
const themes = ['github-light', 'github-dark']

test('Shiki uses the shared grammar and keeps legacy names local', async t => {
  assert.deepEqual(kovaShikiLanguage.aliases, [])
  assert.equal(kovaShikiLanguage.scopeName, 'source.kova')
  assert.deepEqual(kovaShikiLanguage.repository, load('@kova-pl/highlight/textmate').grammar.repository)
  const highlighter = await createHighlighter({ themes, langs: [createKovaShikiLanguage({ aliases: ['keel'] })] })
  t.after(() => highlighter.dispose())
  const html = lang => highlighter.codeToHtml('fn run()', { lang, theme: themes[0] })
  assert.equal(html('keel'), html('kova'))
})

for (const theme of themes) {
  test('Shiki fixtures and Markdown SSR with ' + theme, async t => {
    const highlighter = await createHighlighter({ themes: [theme], langs: [kovaShikiLanguage] })
    t.after(() => highlighter.dispose())
    assert.ok(!highlighter.getLoadedLanguages().includes('keel'))
    const options = { lang: 'kova', theme, includeExplanation: true }
    for (const { source, file, expected } of fixtures) {
      const { tokens } = highlighter.codeToTokens(source, options)
      assert.equal(tokens.map(line => line.map(token => token.content).join('')).join('\n'), source, file)
      for (const [row, col, text, category] of expected) {
        const parts = tokens[row - 1].flatMap(token => token.explanation)
        const styled = parts.map(part => part.scopes.some(s => s.scopeName === scopes[category] + '.kova')
          ? part.content : ' '.repeat(part.content.length)).join('')
        assert.equal(styled.slice(col, col + text.length), text, file + ' ' + row + ' ' + category)
      }
    }
    const { tokens } = highlighter.codeToTokens('/* outer\n/* inner */ still */ return f"{x:.2f}"', options)
    const parts = tokens[1].flatMap(token => token.explanation)
    for (const [text, scope] of [['still', 'comment.block'], ['return', 'keyword.control'],
      ['.2f', 'constant.other.format'], ['x', 'string.quoted.double.interpolated']]) {
      assert.ok(parts.some(p => p.content.includes(text) && p.scopes.some(s => s.scopeName === scope + '.kova')), text)
    }
    const md = new MarkdownIt({ highlight: (code, lang) => highlighter.codeToHtml(code, { lang, theme }) })
    const html = md.render('~~~kova\n' + unsafeText + '\n~~~')
    assert.ok(html.includes('shiki ' + theme))
    assert.doesNotMatch(html, /<\/?script>/i)
    assert.match(html, /(?:&#x3C;|&lt;)script.*(?:&#x26;|&amp;).*你好 🦀/i)
  })
}
