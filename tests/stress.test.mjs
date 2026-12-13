import test from 'node:test'
import assert from 'node:assert/strict'
import { grammar } from './engine.mjs'
import { outputs } from '../scripts/generate-textmate.mjs'

test('07_long_line_stress: 64 KiB near misses', () => {
  const lines = [
    '1'.repeat(65536) + 'e+!',
    '0x' + 'f'.repeat(65536) + 'Z',
    '"\\u{' + 'A'.repeat(65536) + '!',
    'f"{x:.' + '9'.repeat(65536) + '!"',
    '/*' + '*'.repeat(65536),
    'a['.repeat(32768)
  ]
  const regexes = []
  JSON.stringify([...outputs.values()], (key, value) => {
    if (['begin', 'end', 'match', 'start', 'increaseIndentPattern', 'decreaseIndentPattern'].includes(key)) {
      regexes.push(new RegExp(value, 'u'))
    }
    return value
  })
  for (const line of lines) {
    const start = performance.now()
    for (const regex of regexes) regex.test(line)
    const result = grammar.tokenizeLine(line, null, 5000)
    assert(!result.stoppedEarly)
    assert(performance.now() - start < 6000, 'slow tokenization for ' + line.slice(0, 12))
  }
})
