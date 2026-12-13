# Kova editors

Shared editor and syntax highlighting assets for Kova 0.5.0.

Register **Kova** as `kova` with TextMate scope `source.kova`, extension
`.kova`, module filename `mod.kova` and Markdown fence `kova`.
See [compatibility](grammar/COMPATIBILITY.md) for legacy spellings.

| Path | Purpose |
| --- | --- |
| grammar/ | Lexical contract, generated TextMate grammar and editor configuration |
| packages/highlight/ | JavaScript and TypeScript exports and web adapters |
| tree-sitter-kova/ | Native grammar, editor queries, corpus and ABI 15 WASM |
| vscode/ | Planned VS Code integration |
| zed/ | Planned Zed integration |
| fixtures/ | Shared Kova inputs and expected token categories |
| examples/ | [Monaco](examples/monaco/README.md), [CodeMirror 6](examples/codemirror/README.md) and [Tree-sitter](examples/tree-sitter/README.md) integrations |

TextMate consumers load `grammar/kova.tmLanguage.json` and use
`grammar/language-configuration.json` for editing behavior. Other engines
map the ordered categories in `grammar/spec.json` to native rules and
check their token spans against `fixtures/manifest.json`. Preserve input
text exactly and escape it before inserting it into HTML.

## Development

Use Node.js 24 and pnpm 11. Run `pnpm install`, then `pnpm run generate`
after changing the contract. Run `pnpm run generate:tree-sitter` after
changing the spec, parser, scanner or highlight query. See the
[grammar instructions](tree-sitter-kova/README.md) for the WASM build.
Run `pnpm run validate`, `pnpm run build`
and `pnpm test` to check generated files, package exports and tokenization.

## License

Choose either [Apache-2.0](LICENSE-APACHE) or [MIT](LICENSE-MIT).

See [third-party notices](THIRD_PARTY_NOTICES.md) for Tree-sitter attribution and license terms.
