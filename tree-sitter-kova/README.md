# tree-sitter-kova

Kova 0.5.0 editor grammar for .kova files, including mod.kova. The lexical
inventory comes from ../grammar/spec.json. Declaration, type, pattern and
expression rules follow compiler/syntax.kova and compiler/fmt_rules.kova.
This is an editor parser. It tolerates incomplete signatures, consumes an
unfinished block comment to EOF and leaves semantic checks to the compiler.

Run pnpm install at the repository root. From this directory run
`pnpm run generate` after grammar changes and `pnpm test` for the corpus.
Commit generated sources alongside the grammar. The generated C support
headers are from Tree-sitter (MIT). Kova grammar license is Apache-2.0 OR MIT.
