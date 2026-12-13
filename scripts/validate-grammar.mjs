import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RegExpParser, visitRegExpAST } from '@eslint-community/regexpp'
import { directory, outputs, serialize, spec } from './generate-textmate.mjs'
import { lines } from './stress-inputs.mjs'
import onig from './oniguruma.mjs'

const parser = new RegExpParser()
let count = 0
function check(pattern) {
  const regex = new RegExp(pattern, 'u')
  // Keep repetition over single characters. Grouped alternatives may only
  // be optional, never looped. Disallow backreferences and nested loops.
  visitRegExpAST(parser.parseLiteral(regex.toString()), {
    onBackreferenceEnter() { assert.fail(pattern) },
    onQuantifierEnter(node) {
      if (node.max > 1) {
        assert(['Character', 'CharacterSet', 'CharacterClass'].includes(node.element.type), pattern)
      }
    }
  })
  const scanner = onig.createOnigScanner([pattern])
  try {
    for (const line of lines) {
      const start = performance.now()
      regex.test(line)
      scanner.findNextMatchSync(line, 0)
      assert(performance.now() - start < 1000, 'Slow regular expression ' + pattern)
    }
  } finally {
    scanner.dispose()
  }
  count++
}

const keys = new Set(['begin', 'end', 'match', 'start', 'increaseIndentPattern', 'decreaseIndentPattern'])
function walk(value) {
  for (const [key, child] of Object.entries(value)) {
    if (keys.has(key)) check(child)
    else if (key === 'include' && child !== '$self') {
      assert(Object.hasOwn(outputs.get('kova.tmLanguage.json').repository, child.slice(1)), child)
    } else if (typeof child === 'object') walk(child)
  }
}

assert.equal(new Set(spec.annotations).size, 18)
assert.equal(spec.annotations.length, 18)
assert.equal(spec.operatorOrder, 'longest-first')
assert.deepEqual(spec.precedence.toSorted(), Object.keys(spec.scopes)
  .filter(key => !['escape', 'format', 'interpolation'].includes(key)).sort())
assert(!Object.values(spec.keywords).flat().some(word => spec.retired.includes(word)))
for (const [name, value] of outputs) {
  const actual = readFileSync(new URL(name, directory), 'utf8')
  assert(actual === serialize(value), name + ' is stale. Run pnpm run generate.')
  walk(value)
}
console.log('Validated both assets and %d patterns in JavaScript and Oniguruma.', count)
