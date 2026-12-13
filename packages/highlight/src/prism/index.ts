import type { Grammar } from 'prismjs'
import patterns from '../../.generated/patterns'
import { id, spec } from '../spec'

const { strings } = spec
const token = (key: keyof typeof patterns, alias: string) => ({
  pattern: new RegExp(patterns[key]), alias
})

// Each branch consumes a different prefix. At depth four treat further
// openers as text. EOF also closes incomplete comments.
function block(depth: number): string {
  const body = depth === 1 ? '[^*]' : '[^*/]|/(?!\\*)|' + block(depth - 1)
  return '/\\*(?:\\*(?!/)|' + body + ')*(?:\\*/|(?![\\s\\S]))'
}

const escaped = /\\[^\r\n]/.source
const quoted = /"(?:\\[^\r\n]|[^"\\\r\n])*(?:"|\\?$)/.source
// Allow a record literal and quoted arguments inside an interpolation.
const atom = '[^{}"\\r\\n]|' + quoted
const hole = '\\{(?:' + atom + '|\\{(?:' + atom + ')*\\})*(?:\\}|$)'
const formatted = '\\b' + strings.prefix + '"(?:' + escaped +
  '|[^"\\\\{\\r\\n]|\\{\\{|(?!\\{\\{)' + hole + ')*(?:"|\\\\?$)'

const words = {
  number: new RegExp(patterns.number),
  control: token('control', 'keyword'),
  declaration: token('declaration', 'keyword'),
  ownership: token('ownership', 'keyword'),
  primitive: token('primitive', 'builtin'),
  literal: token('literal', 'boolean'),
  contextual: token('contextual', 'constant'),
  type: token('type', 'class-name'),
  function: { pattern: new RegExp('\\b' + spec.identifier + '(?=\\s*\\()'), alias: 'identifier' },
  identifier: new RegExp(patterns.identifier),
  operator: new RegExp(patterns.operator),
  bracket: token('bracket', 'punctuation'),
  separator: token('separator', 'punctuation')
}

const literals = {
  string: { pattern: new RegExp(quoted, 'gm'), greedy: true, inside: { escape: new RegExp(patterns.escape) } },
  char: { pattern: new RegExp(patterns.char, 'gu'), greedy: true }
}

function template(depth: number): Grammar {
  return {
    formatted: {
      pattern: new RegExp(formatted, 'gm'), greedy: true, alias: 'string',
      inside: {
        escape: new RegExp(patterns.escape + '|\\{\\{|\\}\\}'),
        interpolation: {
          pattern: new RegExp(hole, 'gm'), greedy: true,
          inside: {
            format: { pattern: new RegExp('(?<!:)' + strings.format + '(?=\\}$)'), alias: 'symbol' },
            ...(depth > 1 ? template(depth - 1) : {}),
            ...literals,
            ...words
          }
        }
      }
    }
  }
}

export const kovaPrismGrammar: Grammar = {
  doc: { pattern: new RegExp(patterns.doc, 'g'), greedy: true, alias: 'comment' },
  line: { pattern: new RegExp(patterns.line, 'g'), greedy: true, alias: 'comment' },
  block: { pattern: new RegExp(block(4), 'g'), greedy: true, alias: 'comment' },
  ...template(2),
  ...literals,
  annotation: token('annotation', 'builtin'),
  customAnnotation: token('customAnnotation', 'symbol'),
  ...words
}

export function registerKovaPrism(
  Prism: { languages: Record<string, Grammar> },
  { aliases = [] }: { aliases?: string[] } = {}
) {
  Prism.languages[id] = kovaPrismGrammar
  for (const alias of aliases) Prism.languages[alias] = kovaPrismGrammar
  return kovaPrismGrammar
}
