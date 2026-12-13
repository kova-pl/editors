# @kova-pl/highlight

Use ESM imports or CommonJS require with any of the three entry points.
Run `pnpm run build` in the workspace before local consumption.

- `@kova-pl/highlight` exports language metadata and the shared contract.
- `@kova-pl/highlight/spec` exports the complete spec, typed inventories
  and types including `KovaSpec`, `KeywordGroup` and `TokenCategory`.
- `@kova-pl/highlight/textmate` exports `grammar`, `languageConfiguration`
  and a loader factory. Bring your own TextMate engine and Oniguruma setup.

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

The callback returns null for other scopes. The package bundles its JSON
assets and has no runtime dependencies. Adapter directories are reserved
for future work and have no public exports yet.

Licensed under Apache-2.0 OR MIT.
