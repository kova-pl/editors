import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { lines } from '../scripts/stress-inputs.mjs'

const require = createRequire(new URL('../packages/highlight/package.json', import.meta.url))
const entry = '@kova-pl/highlight/tree-sitter'
const { loadKovaTreeSitter, createKovaTreeSitterHighlighter, createKovaOffsetMap,
  metadata, TreeSitterLoadError } = await import('../packages/highlight/dist/tree-sitter/index.js')
const grammar = new URL('../tree-sitter-kova/', import.meta.url)
const fixtures = JSON.parse(readFileSync(new URL('../fixtures/manifest.json', import.meta.url))).fixtures
const wasm = readFileSync(require.resolve(entry + '/kova.wasm'))

function cli(args, status = 0) {
  const result = spawnSync('tree-sitter', args, { cwd: grammar, encoding: 'utf8', timeout: 270000 })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stderr)
  return result.stdout
}

test('shared runtime, pinned ABI, packaged assets and queries', async () => {
  const first = loadKovaTreeSitter({ locateFile: name => require.resolve('web-tree-sitter/' + name) })
  assert.equal(loadKovaTreeSitter(), first)
  const { runtime, language } = await first
  assert.equal(language.name, 'kova')
  assert.equal(language.abiVersion, metadata.abi)
  assert.equal(metadata.abi, 15)
  assert(language.abiVersion >= runtime.MIN_COMPATIBLE_VERSION && language.abiVersion <= runtime.LANGUAGE_VERSION)
  assert.deepEqual(metadata, JSON.parse(readFileSync(require.resolve(entry + '/metadata.json'))))
  assert.equal(createHash('sha256').update(wasm).digest('hex'), metadata.sha256)
  assert.deepEqual(wasm, readFileSync(new URL('tree-sitter-kova.wasm', grammar)))
  assert.deepEqual(readFileSync(require.resolve(entry + '/highlights.scm')),
    readFileSync(new URL('queries/highlights.scm', grammar)))
  for (const file of readdirSync(new URL('queries/', grammar))) {
    const query = new runtime.Query(language, readFileSync(new URL('queries/' + file, grammar), 'utf8'))
    query.delete()
  }
  const bytes = loadKovaTreeSitter({ wasmUrl: wasm })
  assert.equal(bytes, loadKovaTreeSitter({ wasmUrl: wasm }))
  assert.equal((await bytes).language.abiVersion, 15)
})

function nativeCaptures(path, source) {
  const starts = [0]
  for (const line of source.split('\n')) starts.push(starts.at(-1) + Buffer.byteLength(line) + 1)
  const output = cli(['query', '--captures', 'queries/highlights.scm', path])
  const pattern = /capture:\s*\d+ - ([\w.]+), start: \((\d+), (\d+)\), end: \((\d+), (\d+)\)/g
  return Array.from(output.matchAll(pattern), ([, name, r1, c1, r2, c2]) =>
    [name, starts[r1] + Number(c1), starts[r2] + Number(c2)])
}

for (const { file, expected } of fixtures) {
  test(file + ' matches the manifest and native tree and captures', async t => {
    const editor = await createKovaTreeSitterHighlighter()
    t.after(() => editor.dispose())
    const path = '../fixtures/' + file
    const source = readFileSync(new URL(path, grammar), 'utf8')
    const root = editor.parse(source).rootNode
    const malformed = file.startsWith('06')
    assert.equal(root.hasError, malformed)
    if (malformed) {
      assert.equal(root.descendantsOfType('binding').at(-1).text, 'let recovered = 42')
    }
    const native = cli(['parse', '--no-ranges', path], malformed ? 1 : 0)
      .split('\n').filter(line => line.trimStart().startsWith('(') || /^\s*\w+: /.test(line))
      .map(line => line.trim()).join(' ')
    // CLI renders an unexpected character as a childless ERROR.
    assert.equal(root.toString().replace(/\(UNEXPECTED '[^']*'\)/g, '(ERROR)'), native)
    const ranges = editor.highlightRanges()
    assert.deepEqual(ranges.map(r => [r.capture, r.startByte, r.endByte]), nativeCaptures(path, source))
    const buffer = Buffer.from(source)
    for (const r of ranges) {
      assert.equal(source.slice(r.start, r.end), buffer.toString('utf8', r.startByte, r.endByte))
    }
    const starts = [0]
    for (const line of source.split('\n')) starts.push(starts.at(-1) + line.length + 1)
    for (const [row, column, value, category] of expected) {
      const start = starts[row - 1] + column
      const end = start + value.length
      assert.equal(source.slice(start, end), value)
      assert(ranges.some(r => r.start <= start && r.end >= end && r.category === category),
        file + ' ' + row + ' ' + value + ' expected ' + category)
    }
  })
}

test('UTF-8 boundaries round-trip CJK, emoji and subsequent offsets', async t => {
  const source = readFileSync(new URL('../fixtures/04_strings_and_fstrings.kova', grammar), 'utf8')
  const offsets = createKovaOffsetMap(source)
  const editor = await createKovaTreeSitterHighlighter()
  t.after(() => editor.dispose())
  editor.parse(source)
  const range = editor.highlightRanges().find(r => source.slice(r.start, r.end) === '你好 🦀')
  assert.equal(range.end - range.start, 5)
  assert.equal(range.endByte - range.startByte, 11)
  let index = 0, byte = 0
  for (const char of source) {
    index += char.length
    byte += Buffer.byteLength(char)
    assert.equal(offsets.toUtf16(byte), index)
    assert.equal(offsets.toByte(index), byte)
  }
  assert.throws(() => offsets.toByte(range.end - 1), RangeError)
  assert.throws(() => offsets.toUtf16(range.endByte - 1), RangeError)
})

test('incremental edits across Unicode, lines and interpolation agree with full parses', async t => {
  const editor = await createKovaTreeSitterHighlighter()
  const fresh = await createKovaTreeSitterHighlighter()
  t.after(() => { editor.dispose(); fresh.dispose() })
  let source = readFileSync(new URL('../fixtures/04_strings_and_fstrings.kova', grammar), 'utf8')
  editor.parse(source)
  assert.throws(() => editor.edit(source.indexOf('🦀') + 1, source.length, ''), RangeError)
  for (const [before, after] of [['你好 🦀', '新🐳'], ['let text', '// 你好🦀\r\n    let text'],
    ['{x:.2f}', '{bits(x):x}'], ['// 你好🦀\r\n    ', ''], ['🐳', '']]) {
    const start = source.indexOf(before)
    assert(start >= 0)
    const next = editor.edit(start, start + before.length, after)
    source = source.replace(before, after)
    const full = fresh.parse(source)
    assert.equal(full.rootNode.hasError, false)
    assert.equal(next.rootNode.toString(), full.rootNode.toString())
    assert.deepEqual(editor.highlightRanges(), fresh.highlightRanges())
  }
})

test('disposal is idempotent and isolated per document', async () => {
  const editor = await createKovaTreeSitterHighlighter()
  assert.throws(() => editor.highlightRanges(), /Parse/)
  assert.throws(() => editor.edit(0, 0, ''), /Parse/)
  editor.parse('let a = 1')
  editor.dispose()
  editor.dispose()
  assert.throws(() => editor.parse(''), /disposed/)
  assert.throws(() => editor.edit(0, 0, ''), /disposed/)
  assert.throws(() => editor.highlightRanges(), /disposed/)
})

test('invalid paths, bytes and fetch failures are recoverable, source stays local', async t => {
  for (const wasmUrl of ['missing-kova.wasm', new Uint8Array([1, 2, 3])]) {
    await assert.rejects(loadKovaTreeSitter({ wasmUrl }), TreeSitterLoadError)
  }
  const url = 'https://assets.invalid/kova.wasm'
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline') })
  await assert.rejects(loadKovaTreeSitter({ wasmUrl: url }), TreeSitterLoadError)
  fetch.mock.mockImplementation(async () => new Response(wasm))
  const editor = await createKovaTreeSitterHighlighter({ wasmUrl: url })
  t.after(() => editor.dispose())
  editor.parse('let data = "<script>throw 1</script>"')
  editor.edit(4, 8, 'local')
  editor.highlightRanges()
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments), [[url], [url]])
})

test('64 KiB near misses parse and highlight within the editor stress budget', { timeout: 30000 }, async t => {
  const editor = await createKovaTreeSitterHighlighter()
  t.after(() => editor.dispose())
  for (const source of lines) {
    const start = performance.now()
    editor.parse(source)
    editor.highlightRanges()
    assert(performance.now() - start < 6000, source.slice(0, 16))
  }
})

test('the spec distinguishes public annotations, extensions and concatenation', async t => {
  const { annotations } = JSON.parse(readFileSync(new URL('../grammar/spec.json', grammar)))
  const editor = await createKovaTreeSitterHighlighter()
  t.after(() => editor.dispose())
  const source = annotations.map(name => '@' + name).join('\n') +
    '\n@derive_custom fn run() { return foo::run(a ++ b) }'
  assert.equal(editor.parse(source).rootNode.hasError, false)
  const ranges = editor.highlightRanges()
  const values = category => ranges.filter(r => r.category === category).map(r => source.slice(r.start, r.end))
  assert.deepEqual(values('annotation'), annotations.map(name => '@' + name))
  assert.deepEqual(values('customAnnotation'), ['@derive_custom'])
  assert.deepEqual(values('operator'), ['::', '+', '+'])
})
