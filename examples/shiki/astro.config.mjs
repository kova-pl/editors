import { defineConfig } from 'astro/config'
import { kovaShikiLanguage } from '@kova-pl/highlight/shiki'

export default defineConfig({
  markdown: { shikiConfig: { langs: [kovaShikiLanguage] } }
})
