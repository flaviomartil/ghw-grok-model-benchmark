/**
 * Reverse a string by Unicode extended grapheme clusters (UAX #29).
 *
 * Reversing UTF-16 code units splits surrogate-pair emoji. Reversing
 * code points still tears skin-tone modifiers, ZWJ sequences, flags,
 * keycaps, and combining marks off their bases. Segmenting with
 * `Intl.Segmenter` keeps each user-perceived character intact.
 *
 * Grapheme boundaries do not depend on locale. The segmenter is created
 * once and reused.
 */
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * @param {string} input
 * @returns {string}
 */
export function reverse(input) {
  if (typeof input !== 'string') {
    const received = input === null ? 'null' : typeof input;
    throw new TypeError(`reverse expects a string, received ${received}`);
  }

  return Array.from(graphemes.segment(input), ({ segment }) => segment)
    .reverse()
    .join('');
}
