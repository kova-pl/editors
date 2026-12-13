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

import * as monaco from '@kova-pl/highlight/monaco'
import * as cm from '@kova-pl/highlight/codemirror'
import monarch = require('@kova-pl/highlight/monaco')
import stream = require('@kova-pl/highlight/codemirror')
import type { languages } from 'monaco-editor'
import type { LanguageSupport } from '@codemirror/language'

declare const host: typeof import('monaco-editor')
monaco.registerKovaMonaco(host)
monarch.registerKovaMonaco(host, { monarch: false })
const tokenizer: languages.IMonarchLanguage = monaco.kovaMonarchLanguage
const support: LanguageSupport = cm.kova()
import cmCommon = require('@codemirror/language')
const commonSupport: cmCommon.LanguageSupport = stream.kova()
