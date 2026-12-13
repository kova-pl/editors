# Kova for CodeMirror 6

Use [kova() for an editor or kovaLanguage for a Markdown fence](../../../../examples/codemirror/README.md).

## Why StreamLanguage

The shared contract describes lexical spans. A Lezer LR grammar would give
structural nodes for folding, selections and context-sensitive indentation.
It would also require maintaining productions, recovery rules, generated
tables and special handling for nested comments and interpolations.
StreamLanguage can express every fixture span using the shared spec patterns
and a small amount of state, without a parser generation step.

* A comment depth counter keeps nested comments active across lines.
* A stack records strings, formatted text, interpolation expressions and
  nested groups. Only a colon at expression depth zero can start a format
  specifier. Escaped braces are consumed in formatted text before opening
  an expression. Strings inside expressions can push further expressions.
* CodeMirror caches parser state at chunk boundaries. Each checkpoint copies
  the stack so an edit cannot mutate a previous snapshot. At the next line,
  unfinished strings and expressions reset unless a block comment is active.
  Unknown input always consumes at least one code unit.
* The token table uses standard Lezer tags so host themes work without
  adapter-specific CSS. Capitalized names and calls are lexical heuristics.
  The tree has token spans and provides no declaration resolution or
  syntax diagnostics.

The tested StreamLanguage version stops requesting tokens after a token
starts beyond offset 10,000 on a line. A single long token can cover all
64 KiB. On dense lines, highlighting and state changes in the remaining
suffix may be skipped. The stress tests check responsiveness and next-line
recovery. An LR parser would be worth reconsidering for structural editing
or exhaustive highlighting of unusually dense generated files.
