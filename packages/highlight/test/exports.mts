import { language, type KovaSpec } from '@kova-pl/highlight'
import { spec, type TokenCategory } from '@kova-pl/highlight/spec'
import { createTextMateLoader, languageConfiguration } from '@kova-pl/highlight/textmate'
import common = require('@kova-pl/highlight')
import contract = require('@kova-pl/highlight/spec')
import tm = require('@kova-pl/highlight/textmate')

const id: 'kova' = language.id
const category: TokenCategory = 'formatted'
const config: tm.LanguageConfiguration = languageConfiguration
const specs: KovaSpec[] = [common.spec, contract.spec, spec]
const loader: (scope: string) => Promise<string | null> = createTextMateLoader(json => json)

import { kovaShikiLanguage } from '@kova-pl/highlight/shiki'
import shiki = require('@kova-pl/highlight/shiki')
const languages: import('shiki').LanguageRegistration[] = [
  kovaShikiLanguage, shiki.createKovaShikiLanguage({ aliases: ['keel'] })
]

import Prism from 'prismjs'
import { registerKovaPrism } from '@kova-pl/highlight/prism'
import prism = require('@kova-pl/highlight/prism')
registerKovaPrism(Prism)
Prism.tokenize('fn run()', prism.kovaPrismGrammar)

import core from 'highlight.js/lib/core'
import { registerKovaHighlightJs } from '@kova-pl/highlight/highlightjs'
import highlighter = require('@kova-pl/highlight/highlightjs')
registerKovaHighlightJs(core)
core.registerLanguage('kova', highlighter.kovaHighlightJs)
