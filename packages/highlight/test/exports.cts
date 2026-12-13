import trees = require('@kova-pl/highlight/tree-sitter')
import runtime = require('web-tree-sitter')

async function checkCommonJs(options: trees.KovaTreeSitterOptions) {
  const editor = await trees.createKovaTreeSitterHighlighter(options)
  const tree: runtime.Tree = editor.parse('let x = 1')
  const ranges: trees.KovaHighlightRange[] = editor.highlightRanges()
  editor.dispose()
}
