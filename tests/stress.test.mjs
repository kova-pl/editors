import test from 'node:test'
import assert from 'node:assert/strict'
import { grammar } from './engine.mjs'
import { lines } from '../scripts/stress-inputs.mjs'

test('07_long_line_stress: 64 KiB near misses', () => {
  for (const line of lines) {
    const start = performance.now()
    const result = grammar.tokenizeLine(line, null, 5000)
    assert(!result.stoppedEarly)
    assert(performance.now() - start < 6000, 'slow tokenization for ' + line.slice(0, 12))
  }
})
