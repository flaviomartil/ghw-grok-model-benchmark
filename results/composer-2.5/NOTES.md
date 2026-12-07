# Unicode string reverse — composer-2.5 benchmark

## Approach

`reverseString` uses the built-in **`Intl.Segmenter`** API with `{ granularity: 'grapheme' }` (supported in Node 20+). Unicode defines user-perceived characters as *grapheme clusters*, not UTF-16 code units or scalar values.

1. Iterate the input with `segmenter.segment(str)` and collect each `segment` string.
2. Reverse that array of graphemes.
3. Join and return.

This keeps base characters with combining marks, emoji skin tones, ZWJ sequences (e.g. family emoji), and flag sequences (regional indicators) as single units when reversing longer strings. A new `Segmenter` is created per call for simplicity; production code could reuse one instance.

Non-string inputs throw `TypeError`.

## Edge cases covered

| Case | Example | Behavior |
|------|---------|----------|
| Empty / single ASCII | `""`, `"a"` | Identity or simple reverse |
| ASCII words | `"hello"` | Code-point-safe ASCII reverse |
| Standalone emoji | `"👋🌍"` | Emoji order reversed, not split |
| Emoji in text | `"ab👋cd"` | Graphemes reversed |
| Skin tone on wave | `"👋🏽"`, `"hi 👋🏽"` | Tone stays on base emoji |
| ZWJ sequence | `"👨‍👩‍👧‍👦"` | Treated as one grapheme |
| Combining acute | `"e\u0301"`, `"cafe\u0301"` | Mark stays on base letter |
| Combining diaeresis | `"no\u0308ta"` | `o\u0308` remains one cluster |
| Flag emoji | `"🇺🇸"`, `"a🇺🇸b"` | Flag not split into letters |
| Astral / math symbols | `"𝔸𝔹"`, `"maths∑∫"` | Surrogate pairs intact |
| Invalid input | `42`, `null` | `TypeError` |

Not exhaustively tested: locale-specific tailoring edge cases, every Unicode version difference, or performance on very large strings.

## Test command and output

```bash
cd results/composer-2.5 && node --test reverse.test.mjs
```

```
TAP version 13
# Subtest: reverseString
    # Subtest: reverses ASCII
    ok 1 - reverses ASCII
    # Subtest: reverses emoji as single graphemes
    ok 2 - reverses emoji as single graphemes
    # Subtest: keeps skin-tone modifiers with base emoji
    ok 3 - keeps skin-tone modifiers with base emoji
    # Subtest: keeps ZWJ-family emoji sequences
    ok 4 - keeps ZWJ-family emoji sequences
    # Subtest: keeps combining marks on the same grapheme
    ok 5 - keeps combining marks on the same grapheme
    # Subtest: keeps regional-indicator flags as one grapheme
    ok 6 - keeps regional-indicator flags as one grapheme
    # Subtest: handles surrogate pairs and astral symbols
    ok 7 - handles surrogate pairs and astral symbols
    # Subtest: throws on non-string input
    ok 8 - throws on non-string input
    1..8
ok 1 - reverseString
1..1
# tests 8
# suites 1
# pass 8
# fail 0
# cancelled 0
# skipped  0
# todo 0
# duration_ms 61.170595
```

## Time taken

Approximately **3 minutes** wall-clock (implementation, correcting test expectations to match grapheme semantics, NOTES, commit/PR).

## Self-assessment

**Strengths:** Standard, correct approach for modern Node without dependencies; small API surface; tests document real Unicode behavior rather than naive code-unit reversal.

**Weaknesses:** Per-call `Intl.Segmenter` allocation; no optional locale argument; grapheme rules follow the engine’s Unicode/cldr version, so rare sequences might differ across Node versions; initial test expectations wrongly assumed combining marks and flags would split when reversing a lone cluster — fixed after running against `Intl.Segmenter`.

**Confidence:** High for typical emoji, combining characters, and flags in Node 20+; medium for every global Unicode edge case without a property-based or conformance suite.