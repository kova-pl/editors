import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import onig from 'vscode-oniguruma'

const require = createRequire(import.meta.url)
await onig.loadWASM(readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')))
export default onig
