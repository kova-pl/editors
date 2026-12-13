import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'
import { EditorState } from '@codemirror/state'
import { ensureSyntaxTree, syntaxTree, LanguageSupport } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { highlightTree, tags } from '@lezer/highlight'
import { kova, kovaLanguage } from '@kova-pl/highlight/codemirror'
import { checkFixtures } from './editor-fixtures.mjs'
import { lines } from '../scripts/stress-inputs.mjs'

const categories = {
  control: tags.controlKeyword, declaration: tags.definitionKeyword, ownership: tags.modifier,
  contextual: tags.keyword, literal: tags.bool, primitive: tags.standard(tags.typeName),
  type: tags.typeName, identifier: [tags.variableName, tags.function(tags.variableName)],
  annotation: tags.annotation, number: tags.number, bracket: tags.punctuation,
  separator: tags.punctuation, operator: tags.operator, doc: tags.docComment,
  block: tags.comment, line: tags.comment, string: tags.string,
  formatted: tags.special(tags.string), escape: tags.escape, format: tags.meta, char: tags.character
}

function editor(doc, extension = kova()) {
  return EditorState.create({ doc, extensions: [extension] })
}

function highlight(state) {
  const tree = syntaxTree(state)
  const full = tree.length === state.doc.length ? tree : ensureSyntaxTree(state, state.doc.length, 5000)
  assert(full)
  const spans = []
  // Preserve tag identity even when multiple tags have the same base style.
  const styles = []
  highlightTree(full, { style: set => set.length ? String(styles.push(set[0]) - 1) : null },
    (from, to, style) => spans.push({ from, to, type: styles[Number(style)] }))
  return spans
}

test('CodeMirror highlights all fixture spans in Node', () => {
  assert.equal(typeof document, 'undefined')
  assert(kova() instanceof LanguageSupport)
  const common = createRequire(import.meta.url)('@kova-pl/highlight/codemirror')
  assert.equal(common.kova().language, common.kovaLanguage)
  checkFixtures(doc => highlight(editor(doc)), categories)
  const state = editor('fn run()')
  assert.equal(highlight(state)[1].type, tags.function(tags.variableName))
  assert.deepEqual(state.languageDataAt('commentTokens', 0)[0],
    { line: '//', block: { open: '/*', close: '*/' } })
  assert.deepEqual(state.languageDataAt('closeBrackets', 0)[0].brackets, ['{', '[', '(', '"', "'"])
})

test('incremental edits close nested comments and repair interpolation', () => {
  const prefix = 'let x = true\n'.repeat(150)
  let state = editor(prefix + '/* outer\n/* inner */\nreturn f"{f"{x}"}"')
  assert.equal(highlight(state).at(-1).type, tags.comment)
  function edit(from, to, insert) {
    state = state.update({ changes: { from, to, insert } }).state
    const spans = highlight(state)
    assert.deepEqual(spans, highlight(editor(state.doc.toString())))
    return spans
  }
  const at = state.doc.toString().indexOf('return')
  const closed = edit(at, at, '*/ ')
  assert.equal(closed.find(span => span.from === at + 3).type, tags.controlKeyword)
  assert.equal(closed.at(-1).type, tags.special(tags.string))
  const end = state.doc.length
  assert.equal(edit(end - 4, end, '\nlet y = 42').at(-1).type, tags.number)
  assert.deepEqual(edit(end - 4, state.doc.length, '}"}"'), closed)
  assert.equal(edit(at, at + 3, '').at(-1).type, tags.comment)
})

test('Markdown embeds Kova inside a named fence', () => {
  const doc = 'Intro\n\n```kova\n@pure fn run() -> u64 { return 42 }\n```\n'
  const state = editor(doc, markdown({ codeLanguages: info => info === 'kova' ? kovaLanguage : null }))
  const spans = highlight(state)
  for (const [text, tag] of [['@pure', tags.annotation], ['return', tags.controlKeyword], ['42', tags.number]]) {
    assert(spans.some(s => s.type === tag && doc.slice(s.from, s.to) === text))
  }
})

test('64 KiB near misses stay responsive and parsing resumes on the next line', () => {
  for (const line of [...lines, 'a'.repeat(65536)]) {
    const start = performance.now()
    const state = editor(line + (line.startsWith('/*') ? '\n*/' : '') + '\nreturn')
    const spans = highlight(state)
    assert.equal(spans.at(-1).type, tags.controlKeyword)
    if (line.startsWith('aa')) assert.equal(spans[0].to, 65536)
    assert(performance.now() - start < 6000)
  }
})
