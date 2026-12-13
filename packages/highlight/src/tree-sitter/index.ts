import type { Language, Tree } from 'web-tree-sitter'
import type { TokenCategory } from '../spec'
import highlights from '../../.generated/highlights.json'
import manifest from '../../../../tree-sitter-kova/wasm.json'
import { createKovaOffsetMap } from './offsets'

export { createKovaOffsetMap }
export const metadata = { ...manifest }

export interface KovaTreeSitterOptions {
  wasmUrl?: string | Uint8Array
  runtimeWasmUrl?: string
  locateFile?: (name: string, prefix: string) => string
}

export class TreeSitterLoadError extends Error {
  constructor(cause: unknown) {
    super('Unable to load Kova Tree-sitter. Check web-tree-sitter, WASM paths and CSP.', { cause })
    this.name = 'TreeSitterLoadError'
  }
}

type Runtime = typeof import('web-tree-sitter')
let runtime: Promise<Runtime> | undefined
function initialize({ runtimeWasmUrl, locateFile }: KovaTreeSitterOptions) {
  return runtime ??= import('web-tree-sitter').then(async ts => {
    const locate = locateFile ?? (runtimeWasmUrl ? () => runtimeWasmUrl : undefined)
    await ts.Parser.init(locate ? { locateFile: locate } : undefined)
    return ts
  }).catch(cause => {
    runtime = undefined
    throw cause
  })
}

type Loaded = { runtime: Runtime, language: Language }
const urls = new Map<string, Promise<Loaded>>()
const buffers = new WeakMap<Uint8Array, Promise<Loaded>>()

async function load(options: KovaTreeSitterOptions, asset: string | Uint8Array): Promise<Loaded> {
  const ts = await initialize(options)
  // Language.load accepts a filesystem path on Node and a URL in browsers.
  if (typeof asset === 'string' && asset.startsWith('file:')) {
    const moduleName = 'node:url'
    const { fileURLToPath } = await import(moduleName)
    asset = fileURLToPath(asset)
  }
  if (typeof asset === 'string' && /^https?:/.test(asset)) {
    const response = await fetch(asset)
    if (!response.ok) throw new Error('Kova WASM request failed with HTTP ' + response.status)
    asset = new Uint8Array(await response.arrayBuffer())
  }
  const language = await ts.Language.load(asset)
  if (language.name !== 'kova' || language.abiVersion !== metadata.abi ||
      language.abiVersion < ts.MIN_COMPATIBLE_VERSION || language.abiVersion > ts.LANGUAGE_VERSION) {
    throw new Error('Incompatible Kova grammar or Tree-sitter ABI')
  }
  return { runtime: ts, language }
}

export function loadKovaTreeSitter(options: KovaTreeSitterOptions = {}): Promise<Loaded> {
  const asset = options.wasmUrl ?? new URL('./kova.wasm', import.meta.url).href
  const cached = typeof asset === 'string' ? urls.get(asset) : buffers.get(asset)
  if (cached) return cached
  const pending = load(options, asset).catch(cause => {
    if (typeof asset === 'string') urls.delete(asset)
    else buffers.delete(asset)
    throw new TreeSitterLoadError(cause)
  })
  if (typeof asset === 'string') urls.set(asset, pending)
  else buffers.set(asset, pending)
  return pending
}

const categories: Record<string, TokenCategory> = {
  'comment.documentation': 'doc', 'comment.line': 'line', 'comment.block': 'block',
  attribute: 'annotation', 'attribute.custom': 'customAnnotation',
  number: 'number', boolean: 'literal', character: 'char',
  string: 'string', 'string.special': 'formatted', 'string.escape': 'escape',
  'string.special.format': 'format', 'punctuation.special': 'interpolation',
  'keyword.control': 'control', 'keyword.declaration': 'declaration',
  'keyword.modifier': 'ownership', operator: 'operator', 'punctuation.bracket': 'bracket',
  'punctuation.delimiter': 'separator', 'type.builtin': 'primitive',
  'constant.builtin': 'contextual', type: 'type'
}

export interface KovaHighlightRange {
  start: number
  end: number
  startByte: number
  endByte: number
  capture: string
  category: TokenCategory
}

function point(text: string, index: number) {
  let row = 0, start = 0
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) {
      row++
      start = i + 1
    }
  }
  return { row, column: index - start }
}

export async function createKovaTreeSitterHighlighter(options?: KovaTreeSitterOptions) {
  const { runtime: ts, language } = await loadKovaTreeSitter(options)
  const parser = new ts.Parser()
  const query = (() => {
    try {
      parser.setLanguage(language)
      return new ts.Query(language, highlights)
    } catch (cause) {
      parser.delete()
      throw new TreeSitterLoadError(cause)
    }
  })()
  let tree: Tree | undefined
  let text = ''
  let offsets = createKovaOffsetMap(text)
  let disposed = false

  function check() {
    if (disposed) throw new Error('Kova highlighter is disposed')
  }

  function parse(source: string, previous?: Tree) {
    check()
    const next = parser.parse(source, previous)
    if (!next) throw new Error('Kova parse did not complete')
    tree?.delete()
    tree = next
    text = source
    offsets = createKovaOffsetMap(text)
    return next
  }

  return {
    /** Borrowed until the next parse, edit or dispose. */
    parse: (source: string) => parse(source),
    /** Replace [start, end) in UTF-16 code units and incrementally reparse. */
    edit(start: number, end: number, replacement: string) {
      check()
      if (!tree) throw new Error('Parse a document before editing')
      if (end < start) throw new RangeError('Reversed edit range')
      offsets.toByte(start)
      offsets.toByte(end)
      const next = text.slice(0, start) + replacement + text.slice(end)
      const newEndIndex = start + replacement.length
      const previous = tree.copy()
      try {
        previous.edit(new ts.Edit({
          startIndex: start, oldEndIndex: end, newEndIndex,
          startPosition: point(text, start), oldEndPosition: point(text, end),
          newEndPosition: point(next, newEndIndex)
        }))
        return parse(next, previous)
      } finally {
        previous.delete()
      }
    },
    highlightRanges(): KovaHighlightRange[] {
      check()
      if (!tree) throw new Error('Parse a document before highlighting')
      return query.captures(tree.rootNode).map(({ name, node }) => ({
        start: node.startIndex, end: node.endIndex,
        startByte: offsets.toByte(node.startIndex), endByte: offsets.toByte(node.endIndex),
        capture: name, category: categories[name] ?? 'identifier'
      }))
    },
    dispose() {
      if (disposed) return
      disposed = true
      tree?.delete()
      tree = undefined
      text = ''
      offsets = createKovaOffsetMap(text)
      query.delete()
      parser.delete()
    }
  }
}
