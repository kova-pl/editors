import contract from '../.generated/contract'

export type KovaSpec = typeof contract
export type TokenCategory = keyof KovaSpec['scopes']
export type KeywordGroup = keyof KovaSpec['keywords']

export const spec: KovaSpec = contract
export const {
  id, name, scopeName, extensions, filenames, fences,
  grammarVersion, compilerBaseline, keywords, primitiveTypes,
  annotations, operators, scopes
} = spec
