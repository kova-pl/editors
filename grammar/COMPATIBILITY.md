# Kova 0.5.0 compatibility

Only `kova` is registered. A host may explicitly opt into mapping historical
`keel` or `kovar` input to Kova locally. Never advertise those names as
default language IDs, file associations, aliases or Markdown fences.

The baseline is Keel revision `ed7aa7e48e1986a0369f02a13c18a2aeb3139a74`.
Compare `compiler/fmt_rules.kova` (keyword_kind, fmt_contextual_keyword),
`compiler/lexer.kova` (compound_kind, lex_number, lex_template_hole,
char_escape, lex_block_comment) and `docs/annotations.md`. The older
`kova-docs/grammar/kova.tmLanguage.json` is a comparison point only.

| Area | Editor contract and differences |
| --- | --- |
| Retirement | The compiler tables retain prefix `try`, `orelse` and `sql""`, `cmd""`, `log""` tags. The docs grammar still highlights `orelse`. Treat retired words as identifiers and the quotes as ordinary strings. |
| Words | Highlight `frozen` even outside `ref frozen`. The formatter uses context. Primitive wins for `void`. Capitalized identifiers are type hints, including library types. Only public annotations get built-in scope. |
| Operators | Prefer the longest editor operator. Group `..=`, `<=` and `>=` even where compound_kind splits them. Tokenize compiler `++` as two plus signs. |
| Literals | Keep suffixes with numbers even when the lexer splits them. Highlight escapes without checking scalar range, format precision, separator placement or type validity. Characters take one scalar or one string escape from "strings" in spec.json. The inventory is `\n`, `\r`, `\t`, `\0`, `\"`, `\'`, `\\`, `\xHH`, `\u{H+}` (H denotes a hex digit). |
| TextMate | Recurse for block comments and nested interpolation delimiters. Recover unfinished quotes and holes at line end. Unclosed block comments continue to EOF. Arrays and slices use separate bracket, number and type tokens. |
| Web adapters | Map native styles to spec categories. Flat regex engines need a scanner for nested comments and holes. Document any fallback here before shipping. Preserve whitespace, line endings and Unicode. |
| Tree-sitter | Structural nodes and error recovery may differ. Compare lexical leaves at fixture spans, independently of parse validity. |

### Prism.js

Prism recognizes four block comment levels including the outer comment.
At level four another opener is ordinary text, so the next closer ends
level four. Unclosed comments extend to EOF. The formatted string pattern
supports one additional brace pair at a time inside a hole (for example a
record literal) and two levels of formatted string styling. Deeper nesting
or quotes in complex nested expressions may end a region early. Strings
recover at newline. Function tokens also carry the identifier alias.

### Monaco

Monarch tracks up to 256 block comment levels, including the outer comment,
in one stack frame. At level 256 further openers count as comment text.
The next closer leaves level 256, and adjacent excess closers at the outer boundary are consumed together. Other excess closers can appear as code.
