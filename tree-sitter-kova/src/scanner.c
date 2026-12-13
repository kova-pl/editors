#include "tree_sitter/parser.h"

enum Token { BLOCK_COMMENT, STRING_CONTENT, FORMATTED_CONTENT };

void *tree_sitter_kova_external_scanner_create(void) { return NULL; }
void tree_sitter_kova_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_kova_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_kova_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

bool tree_sitter_kova_external_scanner_scan(void *payload, TSLexer *lexer,
                                           const bool *valid) {
    // A slash inside a literal must never start a comment. During error
    // recovery Tree-sitter enables every external token, so skip this branch.
    if (valid[STRING_CONTENT] != valid[FORMATTED_CONTENT]) {
        bool formatted = valid[FORMATTED_CONTENT];
        bool consumed = false;
        while (!lexer->eof(lexer)) {
            int c = lexer->lookahead;
            if (c == '"' || c == '\\' || c == '\r' || c == '\n' ||
                (formatted && (c == '{' || c == '}'))) break;
            advance(lexer);
            consumed = true;
        }
        lexer->result_symbol = formatted ? FORMATTED_CONTENT : STRING_CONTENT;
        return consumed;
    }
    if (!valid[BLOCK_COMMENT]) return false;
    while (lexer->lookahead == ' ' || (lexer->lookahead >= '\t' && lexer->lookahead <= '\r'))
        lexer->advance(lexer, true);
    if (lexer->lookahead != '/') return false;
    advance(lexer);
    if (lexer->lookahead != '*') return false;
    advance(lexer);

    // Consume the whole token, including unfinished comments at edit time.
    unsigned depth = 1;
    while (depth && !lexer->eof(lexer)) {
        int c = lexer->lookahead;
        advance(lexer);
        if (c == '/' && lexer->lookahead == '*') {
            advance(lexer);
            depth++;
        } else if (c == '*' && lexer->lookahead == '/') {
            advance(lexer);
            depth--;
        }
    }
    lexer->result_symbol = BLOCK_COMMENT;
    return true;
}
