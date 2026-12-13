import type { languages } from 'monaco-editor'
import config from '../../../../grammar/language-configuration.json'
import { patterns as p } from '../lexical'
import { spec } from '../spec'

export const KOVA_MONACO_ID = spec.id
export const kovaMonacoLanguageExtension = {
  id: spec.id,
  extensions: [...spec.extensions],
  filenames: [...spec.filenames],
  aliases: [spec.name, spec.id]
} satisfies languages.ILanguageExtensionPoint

const { comments, brackets, autoClosingPairs, surroundingPairs, folding, indentationRules } = config
const pair = ([open, close]: string[]): [string, string] => [open, close]

export const kovaMonacoLanguageConfiguration: languages.LanguageConfiguration = {
  comments: { ...comments, blockComment: pair(comments.blockComment) },
  brackets: brackets.map(pair),
  autoClosingPairs,
  surroundingPairs: surroundingPairs.map(([open, close]) => ({ open, close })),
  folding: {
    markers: {
      start: new RegExp(folding.markers.start),
      end: new RegExp(folding.markers.end)
    }
  },
  indentationRules: {
    increaseIndentPattern: new RegExp(indentationRules.increaseIndentPattern),
    decreaseIndentPattern: new RegExp(indentationRules.decreaseIndentPattern)
  }
}

// Keep one stack frame for the entire comment, including nested levels.
const maxCommentDepth = 256
const commentState = (depth: number) => depth === 1 ? 'comment' : 'comment' + depth
const commentStates: languages.IMonarchLanguage['tokenizer'] = {}
// Consume adjacent excess closers together so their boundary cannot reopen /*.
const outerClose = new RegExp('(?:' + p.blockClose.source + ')+')
for (let depth = 1; depth <= maxCommentDepth; depth++) {
  const enter = { token: 'comment.block', switchTo: commentState(depth + 1) }
  const leave = { token: 'comment.block', switchTo: commentState(depth - 1) }
  commentStates[commentState(depth)] = [
    [p.blockOpen, depth === maxCommentDepth ? 'comment.block' : enter],
    depth === 1 ? [outerClose, 'comment.block', '@pop'] : [p.blockClose, leave],
    [/[^*/]+|[*/]/, 'comment.block']
  ]
}

// A physical newline ends all unfinished strings and expressions. Only
// block comments consume newlines without returning to the root.
const recover: languages.IMonarchLanguageRule = [/\n/, '', '@popall']
export const kovaMonarchLanguage: languages.IMonarchLanguage = {
  defaultToken: '',
  tokenPostfix: '.' + spec.id,
  includeLF: true,
  ...spec.keywords,
  primitive: spec.primitiveTypes,
  tokenizer: {
    root: [
      recover,
      [/[^\S\n]+/, ''],
      [p.doc, 'comment.doc'],
      [p.line, 'comment'],
      [p.blockOpen, 'comment.block', '@comment'],
      [p.annotation, 'annotation'],
      [p.customAnnotation, 'annotation.custom'],
      [p.formatted, 'string.formatted', '@formatted'],
      [/"/, 'string', '@string'],
      [p.char, 'string.char'],
      [p.number, 'number'],
      [p.badNumber, 'invalid'],
      [p.identifier, { cases: {
        '@control': 'keyword.control',
        '@declaration': 'keyword.declaration',
        '@ownership': 'keyword.ownership',
        '@primitive': 'type.primitive',
        '@literal': 'constant.language',
        '@contextual': 'keyword.contextual',
        '[A-Z].*': 'type',
        '@default': 'identifier'
      } }],
      [p.operator, 'operator'],
      [p.bracket, 'delimiter.bracket'],
      [p.separator, 'delimiter']
    ],
    ...commentStates,
    string: [
      recover,
      [p.escape, 'string.escape'],
      [/"/, 'string', '@pop'],
      [/[^"\\\n]+|\\/, 'string']
    ],
    formatted: [
      recover,
      [p.escape, 'string.escape'],
      [p.escapedBraces, 'string.escape'],
      [/"/, 'string.formatted', '@pop'],
      [/{/, 'delimiter.interpolation', '@expression'],
      [/[^"\\{}\n]+|[\\}]/, 'string.formatted']
    ],
    expression: [
      [/}/, 'delimiter.interpolation', '@pop'],
      [p.format, 'string.format'],
      { include: '@groupStart' },
      { include: '@root' }
    ],
    groupStart: [
      [/[{[(]/, 'delimiter.bracket', '@group']
    ],
    group: [
      [/[}\])]/, 'delimiter.bracket', '@pop'],
      { include: '@groupStart' },
      { include: '@root' }
    ]
  }
}

type MonacoHost = {
  languages: Pick<typeof languages, 'getLanguages' | 'register' |
    'setLanguageConfiguration' | 'setMonarchTokensProvider'>
}

export function registerKovaMonaco(monaco: MonacoHost, options: { monarch?: boolean } = {}) {
  const api = monaco.languages
  if (api.getLanguages().some(language => language.id === spec.id)) return
  api.register(kovaMonacoLanguageExtension)
  api.setLanguageConfiguration(spec.id, kovaMonacoLanguageConfiguration)
  if (options.monarch !== false) api.setMonarchTokensProvider(spec.id, kovaMonarchLanguage)
}
