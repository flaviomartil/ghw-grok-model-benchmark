import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { reverseString } from './reverse.mjs';

describe('reverseString', () => {
  it('reverses ASCII', () => {
    assert.equal(reverseString('hello'), 'olleh');
    assert.equal(reverseString(''), '');
    assert.equal(reverseString('a'), 'a');
  });

  it('reverses emoji as single graphemes', () => {
    assert.equal(reverseString('👋🌍'), '🌍👋');
    assert.equal(reverseString('ab👋cd'), 'dc👋ba');
  });

  it('keeps skin-tone modifiers with base emoji', () => {
    assert.equal(reverseString('👋🏽'), '👋🏽');
    assert.equal(reverseString('hi 👋🏽'), '👋🏽 ih');
  });

  it('keeps ZWJ-family emoji sequences', () => {
    const family = '👨‍👩‍👧‍👦';
    const reversed = reverseString(family);
    assert.equal(reversed, family);
    assert.equal(reverseString(`${family}x`), `x${family}`);
  });

  it('keeps combining marks on the same grapheme', () => {
    assert.equal(reverseString('e\u0301'), 'e\u0301');
    assert.equal(reverseString('cafe\u0301'), 'e\u0301fac');
    assert.equal(reverseString('no\u0308ta'), `at${'o\u0308'}n`);
  });

  it('keeps regional-indicator flags as one grapheme', () => {
    assert.equal(reverseString('🇺🇸'), '🇺🇸');
    assert.equal(reverseString('a🇺🇸b'), 'b🇺🇸a');
  });

  it('handles surrogate pairs and astral symbols', () => {
    assert.equal(reverseString('𝔸𝔹'), '𝔹𝔸');
    assert.equal(reverseString('maths∑∫'), '∫∑shtam');
  });

  it('throws on non-string input', () => {
    assert.throws(() => reverseString(42), TypeError);
    assert.throws(() => reverseString(null), TypeError);
  });
});