import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = file => readFileSync(new URL('../fixtures/' + file, import.meta.url), 'utf8')

// Editors may coalesce adjacent equal tokens or split one span at delimiters.
export function checkFixtures(tokenize, categories) {
  for (const { file, expected } of JSON.parse(read('manifest.json')).fixtures) {
    const doc = read(file)
    const spans = tokenize(doc)
    const starts = [0, ...Array.from(doc.matchAll(/\n/g), m => m.index + 1)]
    for (const [line, column, text, category] of expected) {
      const from = starts[line - 1] + column
      const to = from + text.length
      assert.equal(doc.slice(from, to), text)
      const allowed = [categories[category]].flat()
      let cursor = from
      for (const span of spans) {
        if (span.to <= cursor) continue
        if (span.from > cursor || !allowed.includes(span.type)) break
        cursor = span.to
        if (cursor >= to) break
      }
      assert(cursor >= to, `${file}:${line}:${column} expected ${category} for ${text}`)
    }
  }
}
