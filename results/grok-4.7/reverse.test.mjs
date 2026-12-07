import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { reverse } from './reverse.mjs';

describe('reverse', () => {
  test('returns an empty string unchanged', () => {
    assert.equal(reverse(''), '');
  });

  test('reverses ASCII text, including spaces and punctuation', () => {
    assert.equal(reverse('a'), 'a');
    assert.equal(reverse('hello'), 'olleh');
    assert.equal(reverse('a b!'), '!b a');
  });

  test('keeps a surrogate-pair emoji as one character', () => {
    const emoji = '\u{1F600}';
    const codeUnitReverse = emoji.split('').reverse().join('');

    assert.notEqual(codeUnitReverse, emoji);
    assert.equal(reverse(emoji), emoji);
    assert.equal(reverse(`a${emoji}b`), `b${emoji}a`);
    assert.equal(reverse('\u{1F44D}\u{1F600}'), '\u{1F600}\u{1F44D}');
  });

  test('keeps combining marks attached to their base', () => {
    const acute = 'e\u0301';
    const codePointReverse = Array.from(acute).reverse().join('');

    assert.equal(codePointReverse, '\u0301e');
    assert.equal(reverse(acute), acute);
    assert.equal(reverse(`a${acute}`), `${acute}a`);
    assert.equal(reverse('a\u0301b\u0301'), 'b\u0301a\u0301');
    // Base + diaeresis + dot-below is one grapheme.
    assert.equal(reverse('xa\u0308\u0323'), 'a\u0308\u0323x');
  });

  test('does not normalize precomposed and decomposed characters', () => {
    assert.equal(reverse('é'), 'é');
    assert.equal(reverse('e\u0301'), 'e\u0301');
    assert.notEqual(reverse('e\u0301'), 'é');
    assert.equal(reverse('e\u0301e\u0301'), 'e\u0301e\u0301');
  });

  test('keeps emoji modifiers, ZWJ sequences, flags, and keycaps whole', () => {
    const skinTone = '\u{1F44B}\u{1F3FB}';
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}';
    const couple = '\u{1F469}\u200D\u2764\uFE0F\u200D\u{1F468}';
    const flag = '\u{1F1FA}\u{1F1F8}';
    const keycap = '1\uFE0F\u20E3';
    const heart = '\u2764\uFE0F';
    const england = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';

    for (const grapheme of [skinTone, family, couple, flag, keycap, heart, england]) {
      assert.equal(reverse(grapheme), grapheme);
      assert.equal(reverse(`x${grapheme}y`), `y${grapheme}x`);
    }
  });

  test('reverses a mixed string of text, modifiers, and a flag', () => {
    const input = 'Hi \u{1F44B}\u{1F3FB} cafe\u0301 \u{1F1FA}\u{1F1F8}';
    const expected = '\u{1F1FA}\u{1F1F8} e\u0301fac \u{1F44B}\u{1F3FB} iH';
    assert.equal(reverse(input), expected);
  });

  test('keeps a Tamil base and its vowel sign together', () => {
    assert.equal(reverse('\u0BA8\u0BBFa'), 'a\u0BA8\u0BBF');
  });

  test('treats CRLF as one grapheme so the pair is not flipped', () => {
    assert.equal(reverse('\r\n'), '\r\n');
    assert.equal(reverse('a\r\nb'), 'b\r\na');
    assert.notEqual(reverse('a\r\nb'), 'b\n\ra');
  });

  test('reverses logical Arabic letters and leaves marks on their bases', () => {
    assert.equal(reverse('مرحبا'), 'ابحرم');
    assert.equal(reverse('\u0645\u064E'), '\u0645\u064E');
    assert.equal(reverse('a\u0645\u064E'), '\u0645\u064Ea');
  });

  test('is an involution for ordinary text and well-formed emoji', () => {
    const samples = [
      '',
      'hello',
      'a b!',
      'ae\u0301',
      'Hi \u{1F44B}\u{1F3FB} cafe\u0301 \u{1F1FA}\u{1F1F8}',
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}',
      'a\r\nb',
      '\u0BA8\u0BBFa',
    ];
    for (const sample of samples) {
      assert.equal(reverse(reverse(sample)), sample);
    }
  });

  test('reverses an odd regional-indicator run by original clusters', () => {
    // U+1F1E6 U+1F1E7 U+1F1E8 segments as the AB flag plus a leftover C.
    // The reversed code-point order is C, A, B. Segmenting that result
    // again pairs C+A (the Canada flag) and leaves B, so a second reverse
    // is not the original string.
    const input = '\u{1F1E6}\u{1F1E7}\u{1F1E8}';
    assert.equal(reverse(input), '\u{1F1E8}\u{1F1E6}\u{1F1E7}');
    assert.notEqual(reverse(reverse(input)), input);
  });

  test('moves a leading orphan mark onto the grapheme that now precedes it', () => {
    assert.equal(reverse('\u0301\u0301a'), 'a\u0301\u0301');
  });

  test('rejects non-strings', () => {
    for (const value of [null, undefined, 1, true, ['a'], { toString: () => 'a' }, new String('ab')]) {
      assert.throws(() => reverse(value), TypeError);
    }
  });
});
