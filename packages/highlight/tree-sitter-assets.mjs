import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const grammar = new URL('../../tree-sitter-kova/', import.meta.url)
const read = path => readFileSync(new URL(path, grammar))
const sha = data => createHash('sha256').update(data).digest('hex')
const wasm = read('tree-sitter-kova.wasm')
const highlights = read('queries/highlights.scm')
const manifest = new URL('wasm.json', grammar)
const inputs = ['grammar.js', '../grammar/spec.json', 'src/parser.c', 'src/scanner.c',
  'src/tree_sitter/parser.h', 'queries/highlights.scm']
const metadata = {
  version: JSON.parse(read('package.json')).version,
  abi: Number(read('src/parser.c').toString().match(/#define LANGUAGE_VERSION (\d+)/)[1]),
  sha256: sha(wasm),
  sources: Object.fromEntries(inputs.map(path => [path, sha(read(path))]))
}
const json = JSON.stringify(metadata, null, 2) + '\n'
if (process.argv.includes('--record')) {
  writeFileSync(manifest, json)
} else if (readFileSync(manifest, 'utf8') !== json) {
  throw new Error('Stale Tree-sitter assets. Run pnpm run generate:tree-sitter.')
}

if (process.argv.includes('--copy')) {
  const dir = new URL('dist/tree-sitter/', import.meta.url)
  mkdirSync(dir, { recursive: true })
  writeFileSync(new URL('kova.wasm', dir), wasm)
  writeFileSync(new URL('highlights.scm', dir), highlights)
  writeFileSync(new URL('metadata.json', dir), json)
  // The runtime's public Parser.init signature references this ambient type.
  for (const file of ['index.d.ts', 'index.d.cts']) {
    const types = new URL(file, dir)
    writeFileSync(types, '/// <reference types="emscripten" />\n' + readFileSync(types, 'utf8'))
  }
}

if (process.argv.length === 2) {
  const dir = new URL('.generated/', import.meta.url)
  mkdirSync(dir, { recursive: true })
  writeFileSync(new URL('highlights.json', dir), JSON.stringify(highlights.toString()))
}
