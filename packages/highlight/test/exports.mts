import { language, type KovaSpec } from '@kova-pl/highlight'
import { spec, type TokenCategory } from '@kova-pl/highlight/spec'
import { createTextMateLoader, languageConfiguration } from '@kova-pl/highlight/textmate'
import common = require('@kova-pl/highlight')
import contract = require('@kova-pl/highlight/spec')
import tm = require('@kova-pl/highlight/textmate')

const id: 'kova' = language.id
const category: TokenCategory = 'formatted'
const config: tm.LanguageConfiguration = languageConfiguration
const specs: KovaSpec[] = [common.spec, contract.spec, spec]
const loader: (scope: string) => Promise<string | null> = createTextMateLoader(json => json)
import { createKovaTreeSitterHighlighter, type KovaHighlightRange } from '@kova-pl/highlight/tree-sitter'
import trees = require('@kova-pl/highlight/tree-sitter')

const options: trees.KovaTreeSitterOptions = { wasmUrl: new Uint8Array() }
async function checkTreeSitterTypes() {
  const highlighter = await createKovaTreeSitterHighlighter(options)
  highlighter.parse('let x = 1')
  const ranges: KovaHighlightRange[] = highlighter.highlightRanges()
  highlighter.dispose()
}
