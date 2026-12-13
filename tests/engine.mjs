import textmate from 'vscode-textmate'
import onig from '../scripts/oniguruma.mjs'
import { readFileSync } from 'node:fs'

const registry = new textmate.Registry({
  onigLib: Promise.resolve(onig),
  loadGrammar: async scope => scope === 'source.kova'
    ? JSON.parse(readFileSync(new URL('../grammar/kova.tmLanguage.json', import.meta.url)))
    : null
})
export const grammar = await registry.loadGrammar('source.kova')
