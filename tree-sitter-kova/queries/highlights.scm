(doc_comment) @comment.documentation
(line_comment) @comment.line
(block_comment) @comment.block
(annotation_name) @attribute
(custom_annotation_name) @attribute.custom
((identifier) @keyword.declaration (#eq? @keyword.declaration "context"))
((identifier) @keyword.modifier (#eq? @keyword.modifier "frozen"))
(number) @number
(boolean) @boolean
(character) @character
(string_content) @string
(string "\"" @string)
(formatted_content) @string.special
(formatted_string ["f\"" "\""] @string.special)
[(escape) (escaped_brace)] @string.escape
(format_spec) @string.special.format
(interpolation ["{" "}"] @punctuation.special)

["if" "else" "match" "select" "for" "in" "while" "break" "continue"
 "return" "defer" "errdefer" "with" "catch"] @keyword.control
["package" "import" "pub" "struct" "enum" "trait" "impl" "fn" "type"
 "comptime" "let" "const" "extern" "unsafe" "dyn" "as"] @keyword.declaration
["mut" "move" "ref" "frozen" "own" "new"] @keyword.modifier
["->" "=>" "::" "..=" ".." "?." "??" "?" "&&" "||" "!" "==" "!=" "<=" ">="
 "<<=" ">>=" "+=" "-=" "*=" "/=" "%=" "&=" "|=" "^=" "=" "<<" ">>"
 "+" "-" "*" "/" "%" "&" "|" "^" "~" "<" ">"] @operator
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
[":" "," ";" "."] @punctuation.delimiter

; Specific names take precedence over the general identifier capture.
((identifier) @type.builtin
 (#any-of? @type.builtin "i8" "i16" "i32" "i64" "i128" "isize" "u8" "u16"
  "u32" "u64" "u128" "usize" "f32" "f64" "bool" "char" "void" "String"))
((identifier) @constant.builtin
 (#any-of? @constant.builtin "self" "Self" "builtin" "Some" "None" "Ok" "Err"))
(ERROR (identifier) @keyword.declaration (#any-of? @keyword.declaration "fn" "let" "const"))
((identifier) @type (#match? @type "^[A-Z]"))
(function_declaration name: (identifier) @function)
(call function: (identifier) @function.call)
(field_expression field: (identifier) @property)
(parameter name: (identifier) @variable.parameter)
(identifier) @variable
