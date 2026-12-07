/**
 * Reverse a string by Unicode grapheme clusters (user-perceived characters).
 *
 * Code-point reversal (`[...str].reverse()`) still splits combining marks,
 * ZWJ emoji sequences, skin-tone modifiers, regional-indicator flags, and
 * variation selectors. Intl.Segmenter with granularity "grapheme" follows
 * UAX #29, so those stay together as a single unit.
 */
const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});

export function reverse(str) {
  if (typeof str !== 'string') {
    throw new TypeError(`Expected string, got ${typeof str}`);
  }

  return Array.from(graphemeSegmenter.segment(str), ({ segment }) => segment)
    .reverse()
    .join('');
}
