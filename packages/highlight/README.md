# @kova-pl/highlight

Use ESM imports or CommonJS require with any entry point.
Run `pnpm run build` in the workspace before local consumption.

- `@kova-pl/highlight` exports language metadata and the shared contract.
- `@kova-pl/highlight/spec` exports the complete spec, typed inventories
  and types including `KovaSpec`, `KeywordGroup` and `TokenCategory`.
- `@kova-pl/highlight/textmate` exports `grammar`, `languageConfiguration`
  and a loader factory. Bring your own TextMate engine and Oniguruma setup.
- `@kova-pl/highlight/shiki`, `/prism` and `/highlightjs` provide adapters
  for Shiki, Prism and highlight.js.
- `@kova-pl/highlight/monaco` and `/codemirror` support Monaco and CodeMirror 6.
- `@kova-pl/highlight/tree-sitter` exports lazy WASM loading, incremental
  highlighting and UTF-8/UTF-16 conversion. Install the optional peer
  `web-tree-sitter@0.26.10` for this entry point. TypeScript users also need
  `@types/emscripten` for the runtime declarations.

```js
import textmate from 'vscode-textmate'
import { language } from '@kova-pl/highlight'
import { createTextMateLoader } from '@kova-pl/highlight/textmate'

export function loadKova(onigLib) {
  const registry = new textmate.Registry({
    onigLib,
    loadGrammar: createTextMateLoader(textmate.parseRawGrammar)
  })
  return registry.loadGrammar(language.scopeName)
}
```

The callback returns null for other scopes. For structured highlights see
the [Node, browser and CSP examples](../../examples/tree-sitter/README.md).
The Tree-sitter entry point ships the Kova grammar WASM, highlights.scm
and metadata.json as individual asset exports.

Licensed under Apache-2.0 OR MIT.
