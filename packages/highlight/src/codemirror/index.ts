import { LanguageSupport, StreamLanguage, type StreamParser, type StringStream } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { patterns } from '../lexical'
import { spec } from '../spec'

type Frame = 'string' | 'formatted' | 'expression' | 'group'
interface State {
  commentDepth: number
  stack: Frame[]
}

const tokenTable = {
  control: tags.controlKeyword,
  declaration: tags.definitionKeyword,
  ownership: tags.modifier,
  contextual: tags.keyword,
  literal: tags.bool,
  primitive: tags.standard(tags.typeName),
  typeName: tags.typeName,
  identifier: tags.variableName,
  call: tags.function(tags.variableName),
  annotation: tags.annotation,
  customAnnotation: tags.meta,
  doc: tags.docComment,
  comment: tags.comment,
  string: tags.string,
  formatted: tags.special(tags.string),
  escape: tags.escape,
  format: tags.meta,
  char: tags.character,
  number: tags.number,
  operator: tags.operator,
  punctuation: tags.punctuation,
  invalid: tags.invalid
}

const words = new Map<string, string>()
for (const [group, items] of Object.entries(spec.keywords)) {
  for (const word of items) words.set(word, group)
}
// Primitive takes precedence over literal for void.
for (const word of spec.primitiveTypes) words.set(word, 'primitive')

// Anchor Stream.match at the cursor to avoid searching the remaining line
// for every failed alternative.
const p = Object.fromEntries(Object.entries(patterns).map(([key, re]) =>
  [key, new RegExp('^' + re.source)])) as typeof patterns

function block(stream: StringStream, state: State) {
  do {
    if (stream.match(p.blockOpen)) state.commentDepth++
    else if (stream.match(p.blockClose)) state.commentDepth--
    else stream.match(/^[^*/]+|^[*/]/)
  } while (state.commentDepth && !stream.eol())
  return 'comment'
}

function quoted(stream: StringStream, stack: Frame[], frame: 'string' | 'formatted') {
  if (stream.match(p.escape)) return 'escape'
  if (stream.match(spec.strings.quote)) {
    stack.pop()
    return frame
  }
  if (frame === 'formatted') {
    if (stream.match(p.escapedBraces)) return 'escape'
    if (stream.match('{')) {
      stack.push('expression')
      return 'punctuation'
    }
    stream.match(/^[^"\\{}]+|^[\\}]/)
  } else {
    stream.match(/^[^"\\]+|^\\/)
  }
  return frame
}

function token(stream: StringStream, state: State): string | null {
  const { stack } = state
  if (stream.sol() && !state.commentDepth) stack.length = 0
  if (state.commentDepth) return block(stream, state)
  const frame = stack.at(-1)
  if (frame === 'string' || frame === 'formatted') return quoted(stream, stack, frame)
  if (stream.match(p.blockOpen, false)) return block(stream, state)
  if (stream.eatSpace()) return null
  if (stream.match(p.doc)) return 'doc'
  if (stream.match(p.line)) return 'comment'
  if (stream.match(p.annotation)) return 'annotation'
  if (stream.match(p.customAnnotation)) return 'customAnnotation'
  if (stream.match(p.formatted)) {
    stack.push('formatted')
    return 'formatted'
  }
  if (stream.match(spec.strings.quote)) {
    stack.push('string')
    return 'string'
  }
  if (stream.match(p.char)) return 'char'
  if (stream.match(p.number)) return 'number'
  if (stream.match(p.badNumber)) return 'invalid'
  if (stream.match(p.identifier)) {
    const word = stream.current()
    return words.get(word) ?? (/^[A-Z]/.test(word) ? 'typeName' :
      stream.match(/^\s*\(/, false) ? 'call' : 'identifier')
  }
  if (frame === 'expression' && stream.match(p.format)) return 'format'
  if (stream.match(p.operator)) return 'operator'
  if (stream.match(p.bracket)) {
    const bracket = stream.current()
    if (frame && /[{[(]/.test(bracket)) stack.push('group')
    else if (frame === 'group' || (frame === 'expression' && bracket === '}')) stack.pop()
    return 'punctuation'
  }
  if (stream.match(p.separator)) return 'punctuation'
  stream.next()
  return null
}

const [open, close] = spec.comments.block
export const kovaStreamParser: StreamParser<State> = {
  name: spec.id,
  startState: () => ({ commentDepth: 0, stack: [] }),
  copyState: state => ({ ...state, stack: [...state.stack] }),
  token,
  tokenTable,
  languageData: {
    commentTokens: { line: spec.comments.line, block: { open, close } },
    closeBrackets: { brackets: [...spec.brackets.map(([left]) => left), spec.strings.quote, spec.strings.char] }
  }
}

export const kovaLanguage = StreamLanguage.define(kovaStreamParser)

export function kova(): LanguageSupport {
  return new LanguageSupport(kovaLanguage)
}
