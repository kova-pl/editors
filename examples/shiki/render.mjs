// Shared by server and client. Load the engine once on first use.
let ready
export function getHighlighter() {
  return ready ??= Promise.all([import('shiki'), import('@kova-pl/highlight/shiki')])
    .then(([{ createHighlighter }, { kovaShikiLanguage }]) =>
      createHighlighter({ langs: [kovaShikiLanguage], themes: ['github-dark'] }))
}

export async function renderKova(code) {
  return (await getHighlighter()).codeToHtml(code, { lang: 'kova', theme: 'github-dark' })
}
