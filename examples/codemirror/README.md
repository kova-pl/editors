# CodeMirror 6

Install `@kova-pl/highlight`, `@codemirror/state`, `@codemirror/language`,
`@lezer/highlight`, `@codemirror/view` and `codemirror`. The fence example
also uses `@codemirror/lang-markdown`.

## Standalone editor and theme switching

Save as `editor.js`. Only call `mount` in the browser. In Node you can use
`EditorState.create({ doc, extensions: [kova()] })` directly.

```js
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { kova } from '@kova-pl/highlight/codemirror'

const theme = new Compartment()
const dark = EditorView.theme({
  '&': { color: '#eee', backgroundColor: '#202124' },
  '.cm-content': { caretColor: '#eee' }
}, { dark: true })

export function mount(parent, doc = 'fn main() { return 42 }', language = kova()) {
  const state = EditorState.create({
    doc, extensions: [basicSetup, language, theme.of([])]
  })
  return new EditorView({ state, parent })
}

export function setDark(view, enabled) {
  view.dispatch({ effects: theme.reconfigure(enabled ? dark : []) })
}
```

```js
import { mount, setDark } from './editor.js'
const view = mount(document.querySelector('#editor'))
document.querySelector('#dark').onchange = event => setDark(view, event.target.checked)
// Call view.destroy() when removing the editor.
```

## Markdown fences

```js
import { markdown } from '@codemirror/lang-markdown'
import { kovaLanguage } from '@kova-pl/highlight/codemirror'
import { mount } from './editor.js'

const language = markdown({
  codeLanguages: info => info.trim() === 'kova' ? kovaLanguage : null
})
const doc = '# Example\n\n```kova\n@pure fn answer() -> i32 { return 42 }\n```'
const view = mount(document.querySelector('#markdown'), doc, language)
```

## React

```jsx
import { useEffect, useRef } from 'react'
import { mount } from './editor.js'

export function KovaEditor() {
  const host = useRef(null)
  useEffect(() => {
    const view = mount(host.current)
    return () => view.destroy()
  }, [])
  return <div ref={host} />
}
```

## Vue

```vue
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { mount } from './editor.js'
const host = ref(null)
let view
onMounted(() => { view = mount(host.value) })
onBeforeUnmount(() => view.destroy())
</script>
<template><div ref="host" /></template>
```

## Svelte

```svelte
<script>
  import { onMount } from 'svelte'
  import { mount } from './editor.js'
  let host
  onMount(() => {
    const view = mount(host)
    return () => view.destroy()
  })
</script>
<div bind:this={host}></div>
```
