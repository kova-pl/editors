import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import textmate from 'vscode-textmate'
import onig from '../../../scripts/oniguruma.mjs'
import { spec, outputs } from '../../../scripts/generate-textmate.mjs'

const require = createRequire(import.meta.url)
for (const [mode, load] of [['ESM', path => import(path)], ['CommonJS', require]]) {
  test(mode + ' package entry points and registry', async () => {
    const root = await load('@kova-pl/highlight')
    const contract = await load('@kova-pl/highlight/spec')
    const tm = await load('@kova-pl/highlight/textmate')
    assert.deepEqual(root.spec, spec)
    assert.deepEqual(contract.spec, spec)
    assert.deepEqual(tm.grammar, outputs.get('kova.tmLanguage.json'))
    assert.deepEqual(tm.languageConfiguration, outputs.get('language-configuration.json'))
    const loadGrammar = tm.createTextMateLoader(textmate.parseRawGrammar)
    assert.equal(await loadGrammar('source.keel'), null)
    const registry = new textmate.Registry({ onigLib: Promise.resolve(onig), loadGrammar })
    const grammar = await registry.loadGrammar(root.language.scopeName)
    assert.equal(grammar.tokenizeLine('catch').tokens[0].scopes.at(-1), 'keyword.control.kova')
    registry.dispose()
  })
}
