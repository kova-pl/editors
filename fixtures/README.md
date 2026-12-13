# Shared lexical probes

Each manifest entry names a UTF-8 input. The snippets target lexical
behavior and may need surrounding declarations or contain deliberate errors.
Each expected tuple gives a one-based line, zero-based UTF-16 column,
exact source text and category from grammar/spec.json. Check the full
span, allowing adjacent tokens with the same category. Nested categories
take priority. Preserve every input character, including whitespace and
line endings. The stress case 07 is generated in tests/stress.test.mjs.
