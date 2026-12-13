import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spec } from '../scripts/generate-textmate.mjs'
import { grammar } from './engine.mjs'

const read = file => readFileSync(new URL('../fixtures/' + file, import.meta.url), 'utf8')
const scope = category => spec.scopes[category] + '.kova'

for (const { file, expected } of JSON.parse(read('manifest.json')).fixtures) {
  test(file, () => {
    const input = read(file)
    let stack = null
    const spans = []
    const restored = input.split(/(\r\n|\n|\r)/).map((line, index) => {
      if (index % 2) return line
      const { tokens, ruleStack } = grammar.tokenizeLine(line, stack)
      stack = ruleStack
      const categories = []
      spans.push(categories)
      return tokens.map(({ startIndex, endIndex, scopes }) => {
        const text = line.slice(startIndex, endIndex)
        assert.equal(startIndex, categories.length)
        for (let i = 0; i < text.length; i++) categories.push(scopes.at(-1))
        return text
      }).join('')
    }).join('')
    assert.equal(restored, input)
    const lines = input.split(/\r\n|\n|\r/)
    for (const [line, column, text, category] of expected) {
      assert(lines[line - 1].startsWith(text, column), text)
      for (let i = column; i < column + text.length; i++) {
        assert.equal(spans[line - 1][i], scope(category), line + ':' + i + ' ' + text)
      }
    }
  })
}

function singleToken(text, category) {
  const { tokens } = grammar.tokenizeLine(text)
  assert.equal(tokens.length, 1, text)
  assert.equal(tokens[0].scopes.at(-1), scope(category), text)
}

test('complete active vocabulary, longest operators and suffixes', () => {
  for (const [category, words] of Object.entries(spec.keywords)) {
    for (const word of words) singleToken(word, word === 'void' ? 'primitive' : category)
  }
  for (const type of spec.primitiveTypes) singleToken(type, 'primitive')
  for (const op of spec.operators) singleToken(op, 'operator')
  for (const type of spec.primitiveTypes.slice(0, 14)) singleToken('1_000' + type, 'number')
  for (const name of spec.annotations) singleToken('@' + name, 'annotation')
  singleToken('@test_extra', 'customAnnotation')
})

test('legacy syntax stays ordinary and identity has no aliases', () => {
  assert.deepEqual([spec.id, spec.name, spec.scopeName, spec.extensions, spec.filenames, spec.fences],
    ['kova', 'Kova', 'source.kova', ['.kova'], ['mod.kova'], ['kova']])
  for (const source of spec.retired) {
    const { tokens } = grammar.tokenizeLine(source)
    assert.equal(tokens[0].scopes.at(-1), scope('identifier'))
    for (const token of tokens.slice(1)) assert.equal(token.scopes.at(-1), scope('string'))
  }
})
