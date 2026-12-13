import rawGrammar from '../../../grammar/kova.tmLanguage.json'
import configuration from '../../../grammar/language-configuration.json'

export interface TextMateRule {
  name?: string
  include?: string
  begin?: string
  end?: string
  match?: string
  patterns?: TextMateRule[]
}

export interface TextMateGrammar {
  name: string
  scopeName: string
  fileTypes: string[]
  patterns: TextMateRule[]
  repository: Record<string, TextMateRule>
}

export const grammar: TextMateGrammar = rawGrammar
export interface LanguageConfiguration {
  comments: { lineComment: string, blockComment: string[] }
  brackets: string[][]
  autoClosingPairs: { open: string, close: string, notIn: string[] }[]
  surroundingPairs: string[][]
  folding: { markers: { start: string, end: string } }
  indentationRules: { increaseIndentPattern: string, decreaseIndentPattern: string }
}

export const languageConfiguration: LanguageConfiguration = configuration

/** Pass vscode-textmate's parseRawGrammar to supply a Registry loadGrammar callback. */
export function createTextMateLoader<T>(parse: (json: string, path: string) => T) {
  return async (scopeName: string): Promise<T | null> => {
    if (scopeName !== grammar.scopeName) return null
    return parse(JSON.stringify(grammar), 'kova.tmLanguage.json')
  }
}
