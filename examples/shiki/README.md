# Kova fences with Shiki

Install `@kova-pl/highlight`, `shiki` and your host. Use the adjacent
Astro config or copy config.mts to .vitepress/config.mts. Use `kova` as
the fence info string. For historical content, substitute
`createKovaShikiLanguage({ aliases: ['keel'] })` from the same adapter.

## MDX with rehype-pretty-code

```js
import { compile } from '@mdx-js/mdx'
import prettyCode from 'rehype-pretty-code'
import { getHighlighter } from './render.mjs'

await compile('~~~kova\nfn run() {}\n~~~', {
  rehypePlugins: [[prettyCode, { theme: 'github-dark', getHighlighter }]]
})
```

## markdown-it on the server

```js
import MarkdownIt from 'markdown-it'
import { getHighlighter } from './render.mjs'

const highlighter = await getHighlighter()
const md = new MarkdownIt({
  highlight: (code, lang) => lang === 'kova'
    ? highlighter.codeToHtml(code, { lang, theme: 'github-dark' }) : ''
})
console.log(md.render('~~~kova\nfn run() {}\n~~~'))
```

## SSR and lazy clients

For SSR, call `await renderKova(code)` from render.mjs in the server loader
and pass the returned string as the html prop. For client-only highlighting
omit that prop. Only pass Shiki output into the HTML sinks. These examples
take a fixed code sample per mount.

React

```jsx
import { useEffect, useState } from 'react'
import { renderKova } from './render.mjs'

export function Sample({ code, html }) {
  const [output, setOutput] = useState(html)
  useEffect(() => { if (!html) void renderKova(code).then(setOutput) }, [])
  return <div dangerouslySetInnerHTML={{ __html: output ?? '' }} />
}
```

Vue

```vue
<script setup>
import { ref, onMounted } from 'vue'
import { renderKova } from './render.mjs'
const props = defineProps({ code: String, html: String })
const output = ref(props.html)
onMounted(async () => { output.value ??= await renderKova(props.code) })
</script>
<template><div v-html="output" /></template>
```

Svelte

```svelte
<script>
  import { onMount } from 'svelte'
  import { renderKova } from './render.mjs'
  export let code
  export let html = ''
  onMount(() => { if (!html) void renderKova(code).then(value => html = value) })
</script>
<div>{@html html}</div>
```
