import { spec } from './spec'

const { numbers: n, strings: s, comments } = spec

function alternatives(items: readonly string[]) {
  return '(?:' + items.map(item => item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')'
}

// Both engines match at the current cursor. Keep fractions ahead of integers
// and require a digit after the dot so that 0..limit stays a range.
const bases = Object.entries(n.radices).map(([prefix, digits]) =>
  prefix + '[' + digits + '][' + digits + '_]*')
const floating = n.decimal + '(?:\\.' + n.decimal + '(?:' + n.exponent + ')?|' + n.exponent + ')'
const integer = '(?:' + [...bases, n.decimal].join('|') + ')'
const escape = '(?:' + [alternatives(s.escapes), s.hexEscape, s.unicodeEscape].join('|') + ')'

export const patterns = {
  doc: new RegExp(alternatives(comments.doc) + '.*'),
  line: new RegExp(alternatives([comments.line]) + '.*'),
  blockOpen: new RegExp(alternatives([comments.block[0]])),
  blockClose: new RegExp(alternatives([comments.block[1]])),
  annotation: new RegExp('@' + alternatives(spec.annotations) + '\\b'),
  customAnnotation: new RegExp('@' + spec.identifier),
  formatted: new RegExp(s.prefix + s.quote),
  escape: new RegExp(escape),
  escapedBraces: new RegExp(alternatives(s.escapedBraces)),
  format: new RegExp(s.format + '(?=})'),
  // Match one Unicode scalar in UTF-16, even in Monarch's non-u mode.
  char: new RegExp("'(?:" + escape + "|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[^'\\\\\\r\\n\\uD800-\\uDFFF])'"),
  number: new RegExp('(?:' + floating + '(?:' + n.floatSuffix + ')?|' +
    integer + '(?:' + n.integerSuffix + '|' + n.floatSuffix + ')?)\\b'),
  // Consume a malformed numeric run at once instead of retrying each suffix.
  badNumber: /[0-9]\w*/,
  identifier: new RegExp(spec.identifier),
  operator: new RegExp(alternatives([...spec.operators].sort((a, b) => b.length - a.length))),
  bracket: new RegExp(alternatives(spec.brackets.flat())),
  separator: new RegExp(alternatives(spec.separators))
}
