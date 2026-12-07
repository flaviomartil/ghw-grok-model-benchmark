/**
 * Reverses a string by grapheme clusters so emoji, combining marks,
 * and regional indicators stay intact.
 *
 * @param {string} str
 * @returns {string}
 */
export function reverseString(str) {
  if (typeof str !== 'string') {
    throw new TypeError('Expected a string');
  }
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const graphemes = [...segmenter.segment(str)].map((part) => part.segment);
  graphemes.reverse();
  return graphemes.join('');
}