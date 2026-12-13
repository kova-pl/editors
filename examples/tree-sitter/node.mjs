// In an installed project import from '@kova-pl/highlight/tree-sitter'.
import { createKovaTreeSitterHighlighter } from '../../packages/highlight/dist/tree-sitter/index.js'

const editor = await createKovaTreeSitterHighlighter()
try {
  const source = 'let title = "你好 🦀"'
  editor.parse(source)
  const start = source.indexOf('🦀')
  editor.edit(start, start + '🦀'.length, '🐳')
  console.table(editor.highlightRanges())
} finally {
  editor.dispose()
}
