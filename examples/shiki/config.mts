import { defineConfig } from 'vitepress'
import { kovaShikiLanguage } from '@kova-pl/highlight/shiki'

export default defineConfig({ markdown: { languages: [kovaShikiLanguage] } })
