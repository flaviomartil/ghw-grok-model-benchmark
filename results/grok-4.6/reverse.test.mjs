import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reverse } from './reverse.mjs';

test('empty string', () => {
  assert.equal(reverse(''), '');
});

test('single ASCII character', () => {
  assert.equal(reverse('a'), 'a');
});

test('ASCII word', () => {
  assert.equal(reverse('hello'), 'olleh');
});

test('palindrome', () => {
  assert.equal(reverse('kayak'), 'kayak');
});

test('spaces and punctuation stay in reversed order', () => {
  assert.equal(reverse('ab cd!'), '!dc ba');
});

test('basic BMP Unicode letters', () => {
  assert.equal(reverse('hola'), 'aloh');
  assert.equal(reverse('привет'), 'тевирп');
});

test('astral-plane emoji (surrogate pairs) stay intact', () => {
  assert.equal(reverse('hi😀'), '😀ih');
  assert.equal(reverse('😀😁😂'), '😂😁😀');
});

test('combining marks stay attached to their base', () => {
  // n + combining diaeresis (U+0308)
  const nDiaeresis = 'n\u0308';
  assert.equal(reverse(`a${nDiaeresis}b`), `b${nDiaeresis}a`);

  // c + combining acute (U+0301) — "abć" reverses as one cluster for ć
  assert.equal(reverse('abc\u0301'), 'c\u0301ba');
});

test('precomposed vs decomposed accented letters', () => {
  assert.equal(reverse('café'), 'éfac');
  assert.equal(reverse('cafe\u0301'), 'e\u0301fac');
});

test('multiple combining marks on one base', () => {
  // a + acute + tilde
  const stacked = 'a\u0301\u0303';
  assert.equal(reverse(`x${stacked}y`), `y${stacked}x`);
});

test('ZWJ emoji sequences reverse as one cluster', () => {
  const family = '👨‍👩‍👧';
  assert.equal(reverse(family), family);
  assert.equal(reverse(`ab${family}cd`), `dc${family}ba`);
});

test('skin-tone modifiers stay with the emoji', () => {
  const wave = '👋🏻';
  assert.equal(reverse(wave), wave);
  assert.equal(reverse(`x${wave}y`), `y${wave}x`);
});

test('regional-indicator flag emoji stays together', () => {
  const us = '🇺🇸';
  assert.equal(reverse(us), us);
  assert.equal(reverse(`go${us}`), `${us}og`);
});

test('emoji with variation selector', () => {
  const heart = '❤️'; // U+2764 U+FE0F
  assert.equal(reverse(heart), heart);
  assert.equal(reverse(`a${heart}b`), `b${heart}a`);
});

test('CRLF is a single grapheme cluster under UAX #29', () => {
  assert.equal(reverse('a\r\nb'), 'b\r\na');
});

test('mixed ASCII, combining, flags, and ZWJ', () => {
  const family = '👨‍👩‍👧';
  const flag = '🇧🇷';
  const input = `hi ${family}${flag}n\u0308`;
  const expected = `n\u0308${flag}${family} ih`;
  assert.equal(reverse(input), expected);
});

test('reversing twice restores the original', () => {
  const samples = [
    '',
    'hello',
    '😀😁',
    'cafe\u0301',
    '👨‍👩‍👧🇺🇸👋🏻',
    'a\r\nb',
  ];
  for (const sample of samples) {
    assert.equal(reverse(reverse(sample)), sample);
  }
});

test('throws TypeError for non-strings', () => {
  assert.throws(() => reverse(null), TypeError);
  assert.throws(() => reverse(undefined), TypeError);
  assert.throws(() => reverse(123), TypeError);
});
