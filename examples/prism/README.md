# Explicit Prism registration

Install `@kova-pl/highlight` and `prismjs`. TypeScript consumers should
also install `@types/prismjs`. Registration only affects the supplied instance.
Pass `{ aliases: ['keel'] }` as the second argument to read historical fences.

## Docusaurus and prism-react-renderer

In a Docusaurus site, swizzle the theme's prism-include-languages module.
Add the import and the call below to the module, preserving its existing
language registrations. Use a kova fence in Markdown.

```js
import { registerKovaPrism } from '@kova-pl/highlight/prism'

export default function prismIncludeLanguages(Prism) {
  registerKovaPrism(Prism)
}
```

For a standalone React component register on the renderer's own instance
before rendering on either the server or the client.

```jsx
import { Highlight, Prism } from 'prism-react-renderer'
import { registerKovaPrism } from '@kova-pl/highlight/prism'

registerKovaPrism(Prism)
export function Sample({ code }) {
  return <Highlight prism={Prism} language="kova" code={code}>
    {({ tokens, getLineProps, getTokenProps }) => <pre>
      {tokens.map((line, i) => <div key={i} {...getLineProps({ line })}>
        {line.map((token, j) => <span key={j} {...getTokenProps({ token })} />)}
      </div>)}
    </pre>}
  </Highlight>
}
```

## Plain browser

Serve index.html alongside node_modules and the built package's dist directory
(or update the two paths to your static asset locations).
