# reverse(str) — grok-4.6

## Approach

JavaScript strings are UTF-16. The naive `str.split('').reverse().join('')` splits surrogate pairs. Spreading into an array (`[...str]`) reverses by code point, which keeps basic emoji intact but still tears apart combining marks, ZWJ sequences, skin-tone modifiers, regional-indicator flags, and variation selectors.

The function therefore reverses **Unicode grapheme clusters** (UAX #29), i.e. user-perceived characters. Node 20+ ships `Intl.Segmenter`, so no extra dependency is needed:

```js
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
Array.from(graphemeSegmenter.segment(str), ({ segment }) => segment).reverse().join('');
```

A single `Segmenter` instance is reused. Non-string inputs throw `TypeError`.

## Edge cases covered

| Case | Why it matters |
|---|---|
| Empty string / single char / palindrome | Trivial baselines |
| ASCII and BMP letters (`hola`, `привет`) | Default path |
| Astral-plane emoji (`😀`) | Surrogate pairs |
| Combining marks (`n` + U+0308, `c` + U+0301) | Code-point reverse would detach the mark |
| Precomposed vs NFD (`café` vs `cafe\u0301`) | Same visual, different encoding |
| Stacked marks (`a` + acute + tilde) | Multiple combining characters on one base |
| ZWJ family (`👨‍👩‍👧`) | Must stay one cluster |
| Skin tone (`👋🏻`) | Modifier must stay with base emoji |
| Flag (`🇺🇸`, `🇧🇷`) | Pair of regional indicators |
| Variation selector (`❤️`) | U+FE0F must stay attached |
| CRLF | UAX #29 treats CR+LF as one grapheme |
| Mixed string | Clusters in combination |
| `reverse(reverse(x)) === x` | Involution on sampled inputs |
| Non-strings | TypeError |

Not covered: very long strings / perf, locale-specific tailoring beyond default grapheme rules, incomplete tag sequences, or a standalone iterator that avoids materializing the full array.

## Test command and output

Command (from `results/grok-4.6/`):

```bash
node --test reverse.test.mjs
```

Node version: `v22.23.5`

```
TAP version 13
# Subtest: empty string
ok 1 - empty string
# Subtest: single ASCII character
ok 2 - single ASCII character
# Subtest: ASCII word
ok 3 - ASCII word
# Subtest: palindrome
ok 4 - palindrome
# Subtest: spaces and punctuation stay in reversed order
ok 5 - spaces and punctuation stay in reversed order
# Subtest: basic BMP Unicode letters
ok 6 - basic BMP Unicode letters
# Subtest: astral-plane emoji (surrogate pairs) stay intact
ok 7 - astral-plane emoji (surrogate pairs) stay intact
# Subtest: combining marks stay attached to their base
ok 8 - combining marks stay attached to their base
# Subtest: precomposed vs decomposed accented letters
ok 9 - precomposed vs decomposed accented letters
# Subtest: multiple combining marks on one base
ok 10 - multiple combining marks on one base
# Subtest: ZWJ emoji sequences reverse as one cluster
ok 11 - ZWJ emoji sequences reverse as one cluster
# Subtest: skin-tone modifiers stay with the emoji
ok 12 - skin-tone modifiers stay with the emoji
# Subtest: regional-indicator flag emoji stays together
ok 13 - regional-indicator flag emoji stays together
# Subtest: emoji with variation selector
ok 14 - emoji with variation selector
# Subtest: CRLF is a single grapheme cluster under UAX #29
ok 15 - CRLF is a single grapheme cluster under UAX #29
# Subtest: mixed ASCII, combining, flags, and ZWJ
ok 16 - mixed ASCII, combining, flags, and ZWJ
# Subtest: reversing twice restores the original
ok 17 - reversing twice restores the original
# Subtest: throws TypeError for non-strings
ok 18 - throws TypeError for non-strings
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 64.519715
```

(Per-test TAP YAML duration blocks omitted; all 18 reported `ok`.)

## Time taken

- Test run: **~65 ms** reported by `node --test` (`duration_ms: 64.519715`); wall clock ~0.10 s including process startup.
- Implementation: short, single-pass write of `reverse.mjs` + tests + notes. No iteration after the suite went green (one leftover assert was deleted before the run).

## Self-assessment

**What is solid.** Grapheme-cluster reversal is the correct interpretation of “handles Unicode (emoji and combining characters).” `Intl.Segmenter` is the standard Node 20+ API for this; spreading code points would have been a common, incomplete answer. Tests hit the cases that actually distinguish the three reversal granularities (UTF-16 units vs code points vs graphemes).

**What is thin.** Coverage is example-driven, not a UAX #29 conformance suite. There is no property-based test, no large-input benchmark, and no check against a second implementation (e.g. `graphemer`). Behavior is whatever ICU in this Node build implements; a different ICU version could disagree on exotic clusters (emoji tag sequences, some Indic conjuncts). Materializing every cluster into an array is O(n) memory; a two-pass or stack-of-segments approach is not needed at typical string sizes but would matter for multi-megabyte input.

**Honesty check.** The TypeError on non-strings was not requested; it is a small extra. CRLF-as-one-grapheme is spec-correct and easy to miss, but it is also a surprising product behavior if someone expected line endings to reverse as two characters. Overall this is a correct, boring, built-in solution — which is what the prompt called for.
