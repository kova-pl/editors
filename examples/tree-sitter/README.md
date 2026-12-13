# Kova structured highlighting

Run `pnpm install` and `pnpm run build` from the repository root. Then run
`node examples/tree-sitter/node.mjs` for a Unicode edit, or
`node examples/tree-sitter/serve.mjs` and open http://127.0.0.1:8123.
The browser shows raw query captures, including overlapping captures for
specialized names. It renders source only through textContent.

The server exposes only the demo and its local assets. Its CSP allows
same-origin scripts and fetches, a hash for the import map, and
`'wasm-unsafe-eval'` for WASM compilation. Run the server with
`--block-wasm` to exercise the plain-text fallback. The page stays editable
when the runtime fails. No editor content is uploaded or executed.

## In an application

Install the optional peer `web-tree-sitter@0.26.10`. With Node, the packaged
grammar resolves relative to the module by default. In browser builds, serve
the following package exports as application/wasm and pass their URLs.

| Package asset | Option |
| --- | --- |
| @kova-pl/highlight/tree-sitter/kova.wasm | wasmUrl |
| web-tree-sitter/web-tree-sitter.wasm | runtimeWasmUrl |

```js
import { createKovaTreeSitterHighlighter } from '@kova-pl/highlight/tree-sitter'

const editor = await createKovaTreeSitterHighlighter({
  wasmUrl: '/assets/kova.wasm',
  runtimeWasmUrl: '/assets/web-tree-sitter.wasm'
})
try {
  editor.parse('let x = 1')
  editor.edit(8, 9, '42')
  console.log(editor.highlightRanges())
} finally {
  editor.dispose()
}
```

Only use trusted grammar artifacts. A Uint8Array is accepted for wasmUrl.
The first load initializes the shared runtime. A locateFile(name, prefix)
callback overrides runtimeWasmUrl. Languages are cached by URL or byte
array identity. Failed loads reject with TreeSitterLoadError and can be retried.

Use one highlighter per document. parse and edit return a borrowed tree,
valid until the next parse, edit or dispose. Use tree.copy() and delete the
copy yourself if retaining a snapshot. Ranges use half-open UTF-16 start/end
and UTF-8 startByte/endByte. The capture field preserves the query name
and category maps it to the shared lexical contract. createKovaOffsetMap
converts offsets at code point boundaries. Invalid boundaries throw RangeError.
