# ghw-grok-model-benchmark

One prompt, three models, run with Grok Build cloud agents for MLH Global Hack Week: Open Source Week (Grok Bot Challenge 2).

**Prompt:** "Write a function that reverses a string, correctly handling Unicode (emoji and combining characters), with tests." (JavaScript, Node 20+, `node:test`)

| Model | Tests | Lines (code + tests) | Pros | Cons |
|---|---|---|---|---|
| Grok 4.7 | 14/14 pass | 145 | Deepest edge cases: CRLF, Tamil, Arabic, keycaps, orphan marks, and an involution property test | More code to read for a small task |
| Grok 4.6 | 18/18 pass | 130 | Most test cases; covers variation selectors, flags, ZWJ and skin tones | Some overlap between tests |
| Composer 2.5 | 8/8 pass | 63 | Fastest and most compact; clean, readable solution | Fewer edge cases (no CRLF or non-Latin scripts) |

All three landed on the same core idea, `Intl.Segmenter` with grapheme granularity. The difference was in how hard each one tested itself.

Run any of them with `cd results/<model> && node --test reverse.test.mjs`.
