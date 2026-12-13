import type { LanguageRegistration } from 'shiki'
import grammar from '../../../../grammar/kova.tmLanguage.json'
import { id, scopeName } from '../spec'

export function createKovaShikiLanguage(
  { aliases = [] }: { aliases?: string[] } = {}
): LanguageRegistration {
  return { ...grammar, name: id, scopeName, aliases: [...aliases] }
}

export const kovaShikiLanguage = createKovaShikiLanguage()
