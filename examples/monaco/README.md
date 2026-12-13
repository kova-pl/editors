# Monaco in the browser

Install `@kova-pl/highlight` and `monaco-editor`. Configure Monaco workers as
usual for your bundler. Save this shared helper as `mount.js`. Importing the
adapter is SSR-safe. Call the helper only after mounting a browser element
with a nonzero height.

```js
import { registerKovaMonaco, KOVA_MONACO_ID } from '@kova-pl/highlight/monaco'

export async function mount(element) {
  const monaco = await import('monaco-editor')
  if (!element.isConnected) return
  registerKovaMonaco(monaco)
  return monaco.editor.create(element, {
    value: 'fn greet() { let message = f"Hello {name}" }',
    language: KOVA_MONACO_ID,
    automaticLayout: true,
    maxTokenizationLineLength: 100000
  })
}
```

## Vanilla

```js
import { mount } from './mount.js'
const editor = await mount(document.querySelector('#editor'))
// Call editor.dispose() on teardown.
```

## React

```jsx
import { useEffect, useRef } from 'react'
import { mount } from './mount.js'

export function KovaEditor() {
  const host = useRef(null)
  useEffect(() => {
    const pending = mount(host.current)
    return () => { pending.then(editor => editor?.dispose()) }
  }, [])
  return <div ref={host} style={{ height: 320 }} />
}
```

## Vue

```vue
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { mount } from './mount.js'
const host = ref(null)
let pending
onMounted(() => { pending = mount(host.value) })
onBeforeUnmount(() => { pending?.then(editor => editor?.dispose()) })
</script>
<template><div ref="host" style="height:320px" /></template>
```

## Svelte

```svelte
<script>
  import { onMount } from 'svelte'
  import { mount } from './mount.js'
  let host
  onMount(() => {
    const pending = mount(host)
    return () => { pending.then(editor => editor?.dispose()) }
  })
</script>
<div bind:this={host} style="height:320px"></div>
```

## Optional TextMate bridge

Monarch needs no WASM. For TextMate themes, call
`registerKovaMonaco(monaco, { monarch: false })` on first registration.
Map `kova` to `source.kova` in your Monaco TextMate bridge and supply
`grammar` from `@kova-pl/highlight/textmate` as JSON. For a vscode-textmate
registry use `createTextMateLoader(parseRawGrammar)` from that entry point
and supply your own Oniguruma runtime. The bridge owns the tokens provider.
Registration skips language IDs already present in the host.
