import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const directory = new URL('../grammar/', import.meta.url)
export const spec = JSON.parse(readFileSync(new URL('spec.json', directory)))
const { comments, strings: s, numbers: n, brackets, id } = spec
const escape = text => text.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
const choices = items => '(?:' + items.map(escape).join('|') + ')'
const word = pattern => '\\b' + pattern + '\\b'
const scope = key => spec.scopes[key] + '.' + id
const match = (key, pattern) => ({ name: scope(key), match: pattern })
const include = key => ({ include: '#' + key })
const region = (key, begin, end, patterns) => ({ name: scope(key), begin, end, patterns })
const lineEnd = delimiter => escape(delimiter) + '|$'

function numberPattern() {
  const bases = Object.entries(n.radices).map(([prefix, digits]) =>
    prefix + '[' + digits + '][' + digits + '_]*')
  const fraction = '\\.' + n.decimal
  const floating = n.decimal + '(?:' + fraction + '(?:' + n.exponent + ')?|' + n.exponent + ')'
  const integer = '(?:' + [...bases, n.decimal].join('|') + ')'
  return word('(?:' + floating + '(?:' + n.floatSuffix + ')?|' +
    integer + '(?:' + n.integerSuffix + '|' + n.floatSuffix + ')?)')
}

function grammar() {
  const [open, close] = comments.block.map(escape)
  const [left, right] = s.interpolation
  const literalEscape = [choices(s.escapes), s.hexEscape, s.unicodeEscape].join('|')
  const operators = [...spec.operators].sort((a, b) => b.length - a.length)
  const repository = {
    doc: match('doc', choices(comments.doc) + '.*'),
    line: match('line', escape(comments.line) + '.*'),
    block: region('block', open, close, comments.nested ? [include('block')] : []),
    annotation: match('annotation', '@' + choices(spec.annotations) + '\\b'),
    customAnnotation: match('customAnnotation', '@' + spec.identifier),
    escape: match('escape', literalEscape),
    formatted: region('formatted', '\\b' + escape(s.prefix + s.quote), lineEnd(s.quote), [
      include('escape'), match('escape', choices(s.escapedBraces)), include('interpolation')
    ]),
    string: region('string', escape(s.quote), lineEnd(s.quote), [include('escape')]),
    char: match('char', s.char + '(?:[^' + s.char + '\\\\\\r\\n]|' + literalEscape + ')' + s.char),
    number: match('number', numberPattern()),
    primitive: match('primitive', word(choices(spec.primitiveTypes))),
    type: match('type', word('[A-Z][A-Za-z0-9_]*')),
    identifier: match('identifier', spec.identifier),
    operator: match('operator', choices(operators)),
    bracket: match('bracket', choices(brackets.flat())),
    separator: match('separator', choices(spec.separators))
  }
  for (const [key, words] of Object.entries(spec.keywords)) {
    repository[key] = match(key, word(choices(words)))
  }

  // Only a top-level colon can introduce the format specification.
  const nested = brackets.map(([start, end], index) => {
    const key = 'group' + index
    repository[key] = { begin: escape(start), end: lineEnd(end), patterns: [include('expression')] }
    return include(key)
  })
  repository.expression = { patterns: [...nested, { include: '$self' }] }
  repository.interpolation = region('interpolation', escape(left), lineEnd(right), [
    match('format', s.format + '(?=' + escape(right) + ')'), include('expression')
  ])
  return {
    name: spec.name, scopeName: spec.scopeName,
    fileTypes: [...spec.extensions.map(ext => ext.slice(1)), ...spec.filenames],
    patterns: spec.precedence.map(include), repository
  }
}

function configuration() {
  const pairs = [...brackets, [s.quote, s.quote], [s.char, s.char]]
  return {
    comments: { lineComment: comments.line, blockComment: comments.block },
    brackets,
    autoClosingPairs: pairs.map(([open, close]) => ({
      open, close, notIn: ['string', 'comment']
    })),
    surroundingPairs: pairs,
    folding: { markers: { start: '^\\s*//\\s*#region\\b', end: '^\\s*//\\s*#endregion\\b' } },
    indentationRules: {
      increaseIndentPattern: '^.*[\\[{(]\\s*$',
      decreaseIndentPattern: '^\\s*[\\]})]'
    }
  }
}

export const outputs = new Map([
  ['kova.tmLanguage.json', grammar()],
  ['language-configuration.json', configuration()]
])
export const serialize = value => JSON.stringify(value, null, 2) + '\n'

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [file, value] of outputs) writeFileSync(new URL(file, directory), serialize(value))
}
