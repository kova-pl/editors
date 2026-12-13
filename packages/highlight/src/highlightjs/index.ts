import type core from 'highlight.js/lib/core'
import patterns from '../../.generated/patterns'
import { id, name, spec } from '../spec'

type Core = typeof core
type Factory = Parameters<Core['registerLanguage']>[1]
type Mode = ReturnType<Factory>['contains'][number]

const match = (scope: string, pattern: string): Mode => ({
  scope, match: new RegExp(pattern), relevance: 0
})

export const kovaHighlightJs: Factory = (_hljs) => {
  const escape = match('char.escape', patterns.escape)
  const string: Mode = { scope: 'string', begin: /"/, end: /"|$/, contains: [escape], relevance: 0 }
  const formatted: Mode = { ...string, begin: new RegExp('\\b' + spec.strings.prefix + '"') }
  const expression: Mode[] = [
    match('comment.documentation', patterns.doc),
    match('comment', patterns.line),
    { scope: 'comment', begin: /\/\*/, end: /\*\//, contains: ['self'], relevance: 0 },
    match('meta', patterns.annotation),
    match('meta.custom', patterns.customAnnotation),
    formatted, string,
    match('string.char', patterns.char),
    match('number', patterns.number),
    match('keyword', patterns.control),
    match('keyword', patterns.declaration),
    match('keyword', patterns.ownership),
    match('type', patterns.primitive),
    match('literal', patterns.literal),
    match('built_in', patterns.contextual),
    match('type', patterns.type),
    match('title.function', '\\b' + spec.identifier + '(?=\\s*\\()'),
    match('operator', patterns.operator)
  ]

  // highlight.js compiles recursive modes in place. Keep the graph per host.
  const record: Mode = { begin: /\{/, end: /\}|$/, contains: [...expression, 'self'], relevance: 0 }
  formatted.contains = [
    escape, match('char.escape', '\\{\\{|\\}\\}'),
    {
      scope: 'subst', begin: /\{/, end: /\}|$/, relevance: 0,
      contains: [match('symbol', spec.strings.format + '(?=\\})'), record, ...expression]
    }
  ]
  return { name, unicodeRegex: true, disableAutodetect: true, contains: expression }
}

export function registerKovaHighlightJs(
  hljs: Core,
  { aliases = [] }: { aliases?: string[] } = {}
) {
  if (!hljs.getLanguage(id)) hljs.registerLanguage(id, kovaHighlightJs)
  if (aliases.length) hljs.registerAliases(aliases, { languageName: id })
}
