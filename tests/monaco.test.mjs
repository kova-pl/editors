import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'
import {
  KOVA_MONACO_ID, kovaMonacoLanguageExtension, kovaMonacoLanguageConfiguration,
  kovaMonarchLanguage, registerKovaMonaco
} from '@kova-pl/highlight/monaco'
import { compile } from 'monaco-editor/esm/vs/editor/standalone/common/monarch/monarchCompile.js'
import { MonarchTokenizer } from 'monaco-editor/esm/vs/editor/standalone/common/monarch/monarchLexer.js'
import { checkFixtures } from './editor-fixtures.mjs'
import { lines } from '../scripts/stress-inputs.mjs'

// Unencoded tokens need neither a theme service nor embedded languages.
const lexer = new MonarchTokenizer(null, null, KOVA_MONACO_ID,
  compile(KOVA_MONACO_ID, kovaMonarchLanguage), {
    getValue: () => 100000,
    onDidChangeConfiguration: () => ({ dispose() {} })
  })
test.after(() => lexer.dispose())

function tokenize(doc) {
  let state = lexer.getInitialState()
  const spans = []
  let start = 0
  for (const line of doc.split('\n')) {
    const { tokens, endState } = lexer.tokenize(line, true, state)
    tokens.forEach(({ offset, type }, i) => spans.push({
      from: start + offset, to: start + (tokens[i + 1]?.offset ?? line.length),
      type: type.replace(/\.kova$/, '')
    }))
    state = endState
    start += line.length + 1
  }
  return spans
}

test('Monarch compiles and covers every shared fixture span', () => {
  assert.equal(kovaMonarchLanguage.includeLF, true)
  for (const key of ['root', 'comment', 'formatted', 'expression', 'group', 'string']) {
    assert(kovaMonarchLanguage.tokenizer[key].length)
  }
  checkFixtures(tokenize, {
    control: 'keyword.control', declaration: 'keyword.declaration', ownership: 'keyword.ownership',
    contextual: 'keyword.contextual', literal: 'constant.language', primitive: 'type.primitive',
    type: 'type', identifier: 'identifier', annotation: 'annotation', number: 'number',
    bracket: 'delimiter.bracket', separator: 'delimiter', operator: 'operator',
    doc: 'comment.doc', block: 'comment.block', line: 'comment', string: 'string',
    formatted: 'string.formatted', escape: 'string.escape', format: 'string.format', char: 'string.char'
  })
  assert.equal(tokenize('f"{f"{x\nlet').at(-1).type, 'keyword.declaration')
})

test('Monarch tracks nested block comments across lines without exhausting its stack', () => {
  for (const depth of [150, 256, 300]) {
    const tracked = Math.min(depth, 256)
    const doc = '/*'.repeat(depth) + '\n' + '*/'.repeat(tracked - 1) + 'still inside*/let'
    const spans = tokenize(doc)
    assert.deepEqual(spans.map(span => span.type), ['comment.block', 'comment.block', 'keyword.declaration'])
    assert.equal(spans.at(-1).from, doc.length - 3)
    assert.equal(tokenize('/*'.repeat(depth) + '*/'.repeat(depth) + ' let').at(-1).type, 'keyword.declaration')
  }
})

test('SSR imports and repeated registration configure one provider', () => {
  assert.equal(typeof window, 'undefined')
  assert.equal(createRequire(import.meta.url)('@kova-pl/highlight/monaco').KOVA_MONACO_ID, 'kova')
  const registered = []
  const calls = []
  const host = { languages: {
    getLanguages: () => registered,
    register: ext => registered.push(ext),
    setLanguageConfiguration: (...args) => calls.push(args),
    setMonarchTokensProvider: (...args) => calls.push(args)
  } }
  registerKovaMonaco(host)
  registerKovaMonaco(host)
  assert.deepEqual(registered, [kovaMonacoLanguageExtension])
  assert.deepEqual(calls, [['kova', kovaMonacoLanguageConfiguration], ['kova', kovaMonarchLanguage]])
  assert(kovaMonacoLanguageConfiguration.folding.markers.start.test('// #region'))
  assert(kovaMonacoLanguageConfiguration.indentationRules.increaseIndentPattern.test('fn x() {'))
  registered.length = 0
  registerKovaMonaco(host, { monarch: false })
  assert.equal(calls.length, 3)
})

test('Monarch processes 64 KiB near misses', () => {
  for (const line of lines) {
    const start = performance.now()
    const spans = tokenize(line)
    assert.equal(spans.at(-1).to, line.length)
    assert(spans.some(span => span.type))
    assert(performance.now() - start < 6000)
  }
})
