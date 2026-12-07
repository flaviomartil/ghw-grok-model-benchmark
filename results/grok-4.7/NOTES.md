# grok-4.7 — Unicode string reverse

## Approach

`reverse` walks the string with `Intl.Segmenter` at `granularity: 'grapheme'` and reverses that sequence. Extended grapheme clusters (UAX #29) are the unit that stays intact: a base plus its combining marks, an emoji plus a skin tone, a ZWJ sequence, a regional-indicator flag, a keycap, and an emoji tag sequence such as the England flag.

UTF-16 code-unit reversal splits surrogate pairs. Code-point reversal still peels modifiers and combining marks off their bases. Grapheme segmentation is locale-independent, so the segmenter is created once at module load with the default locale and reused.

The function accepts only string primitives. `null`, numbers, objects, and boxed `String` objects throw `TypeError`. It does not NFC/NFD-normalize, and it reverses logical order. It does not run the bidirectional algorithm, so Arabic and Hebrew come back as reversed letters rather than a visual mirror of the rendered line.

## Edge cases covered

The tests in `reverse.test.mjs` lock these behaviors:

- Empty string, a single ASCII character, and ASCII with spaces and punctuation.
- A surrogate-pair emoji (`😀`) stays whole, including inside surrounding text. The test also shows that `split('')` corrupts that emoji.
- Combining marks stay on their base (`e` + acute, stacked diaeresis + dot-below, two accented letters swapped).
- Precomposed `é` (U+00E9) and decomposed `e` + acute are not converted into each other.
- Skin tone, a four-person ZWJ family, a couple-with-heart ZWJ sequence, the US flag, a keycap (`1️⃣`), a variation selector (❤️), and the England tag sequence each reverse as one character.
- A mixed string of ASCII, a skin-tone emoji, a decomposed `é`, and a flag.
- A Tamil base plus vowel sign (`நி`).
- CRLF stays one grapheme, so `a\r\nb` becomes `b\r\na` and not `b\n\ra`.
- Arabic letters reverse in logical order, and a fatha stays on meem.
- Double reverse restores the original for those ordinary and well-formed cases.
- An odd regional-indicator run (`🇦` `🇧` `🇨`) is reversed by the original clusters (C, then the AB pair). Segmenting the result again pairs C+A, so a second reverse is not the original. The test asserts the code-point order and that failure.
- A leading orphan mark sequence (`́́a`) is its own cluster; after reversal the marks follow `a` and therefore render on it.
- Non-strings throw `TypeError`.

## Test command and output

Node.js v22.23.5 (the task asked for Node 20+).

```sh
node --test --test-reporter=spec results/grok-4.7/reverse.test.mjs
```

```
▶ reverse
  ✔ returns an empty string unchanged (1.810827ms)
  ✔ reverses ASCII text, including spaces and punctuation (0.149381ms)
  ✔ keeps a surrogate-pair emoji as one character (0.142143ms)
  ✔ keeps combining marks attached to their base (0.1743ms)
  ✔ does not normalize precomposed and decomposed characters (0.098491ms)
  ✔ keeps emoji modifiers, ZWJ sequences, flags, and keycaps whole (0.244689ms)
  ✔ reverses a mixed string of text, modifiers, and a flag (0.093354ms)
  ✔ keeps a Tamil base and its vowel sign together (0.149371ms)
  ✔ treats CRLF as one grapheme so the pair is not flipped (0.178822ms)
  ✔ reverses logical Arabic letters and leaves marks on their bases (0.285096ms)
  ✔ is an involution for ordinary text and well-formed emoji (0.171089ms)
  ✔ reverses an odd regional-indicator run by original clusters (0.080331ms)
  ✔ moves a leading orphan mark onto the grapheme that now precedes it (0.055069ms)
  ✔ rejects non-strings (0.342619ms)
✔ reverse (4.974579ms)
ℹ tests 14
ℹ suites 1
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 67.25877
```

Exit code 0. First green run at 2026-12-07T14:51:09Z.

## Time taken

The prompt arrived at 2026-12-07 14:49 UTC. Probing `Intl.Segmenter` on the tricky sequences, writing the function and tests, and getting the suite green took until 14:51 UTC, about two minutes. The test process itself reported `duration_ms 67.25877`; the suite body was 4.97 ms. No extra dependencies were installed.

## Self-assessment

This is the small solution Node 20+ already allows, not a hand-rolled UAX #29 state machine. Delegating boundaries to `Intl.Segmenter` (ICU in this Node build) is the right call: skin tones, ZWJ sequences, flags, keycaps, tag sequences, and combining marks stay together because the engine implements the spec, and a local reimplementation would be more code that can drift.

The tests are targeted, not a conformance suite. I did not import Unicode's `GraphemeBreakTest.txt`, so an engine bug in an untested class of clusters would pass. The cases the prompt named — emoji and combining characters — are asserted with explicit code points, and a few neighbors (Tamil vowel sign, CRLF, variation selectors, tag sequences) are included because those are the usual ways a "works for emoji" function still breaks.

Two limits are real and are tested instead of papered over. Regional indicators pair statefully, so reversing an odd-length run is not an involution: the reversed string segments differently from the reverse of the original segments. Leading combining marks are a cluster of their own and attach to whatever base ends up before them. Callers who need canonical equivalence have to normalize before calling `reverse`. Callers who need a visual bidi mirror need a different function.

Rejecting non-strings is stricter than the prompt required. I would rather throw than coerce a number or an array through `String()`.
