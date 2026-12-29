import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseColor,
  toHex,
  relativeLuminance,
  contrastRatio,
  checkContrast,
} from '../src/index.js';

const approx = (actual, expected, tolerance = 0.01) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );

test('parses hex colors: long, short, bare, with alpha', () => {
  assert.deepEqual(parseColor('#ff0000'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseColor('#f00'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseColor('00ff00'), { r: 0, g: 255, b: 0 });
  assert.deepEqual(parseColor('#0000ffff'), { r: 0, g: 0, b: 255 });
  assert.deepEqual(parseColor('  #AbC123 '), { r: 0xab, g: 0xc1, b: 0x23 });
});

test('parses rgb() and rgba() strings', () => {
  assert.deepEqual(parseColor('rgb(255, 0, 0)'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseColor('rgba(0, 128, 255, 0.5)'), { r: 0, g: 128, b: 255 });
});

test('parses hsl() and hsla() strings', () => {
  assert.deepEqual(parseColor('hsl(0, 100%, 50%)'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseColor('hsl(120, 100%, 50%)'), { r: 0, g: 255, b: 0 });
  assert.deepEqual(parseColor('hsla(240, 100%, 50%, 0.5)'), { r: 0, g: 0, b: 255 });
});

test('parses {r,g,b} and {h,s,l} objects', () => {
  assert.deepEqual(parseColor({ r: 10, g: 20, b: 30 }), { r: 10, g: 20, b: 30 });
  assert.deepEqual(parseColor({ h: 0, s: 1, l: 0.5 }), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseColor({ h: 0, s: 100, l: 50 }), { r: 255, g: 0, b: 0 });
});

test('rejects unrecognized colors', () => {
  assert.throws(() => parseColor('banana'), TypeError);
  assert.throws(() => parseColor('#12345'), TypeError);
  assert.throws(() => parseColor(null), TypeError);
  assert.throws(() => parseColor({ x: 1 }), TypeError);
});

test('toHex formats lowercase #rrggbb', () => {
  assert.equal(toHex({ r: 255, g: 0, b: 16 }), '#ff0010');
  assert.equal(toHex(parseColor('#ABC')), '#aabbcc');
});

test('relative luminance: black is 0, white is 1', () => {
  approx(relativeLuminance('#000000'), 0, 1e-9);
  approx(relativeLuminance('#ffffff'), 1, 1e-9);
});

test('contrast ratio: black on white is 21:1', () => {
  approx(contrastRatio('#000000', '#ffffff'), 21, 0.01);
  approx(contrastRatio('#ffffff', '#000000'), 21, 0.01); // order-independent
});

test('contrast ratio: identical colors are 1:1', () => {
  approx(contrastRatio('#123456', '#123456'), 1, 1e-9);
  approx(contrastRatio('#ffffff', '#ffffff'), 1, 1e-9);
});

test('contrast ratio: #777777 on white is about 4.48:1', () => {
  approx(contrastRatio('#777777', '#ffffff'), 4.48, 0.01);
});

test('contrast ratio: #767676 on white is about 4.54:1 (lightest AA gray)', () => {
  approx(contrastRatio('#767676', '#ffffff'), 4.54, 0.01);
});

test('checkContrast gives AA/AAA verdicts for normal and large text', () => {
  const gray = checkContrast('#777777', '#ffffff'); // ~4.48
  assert.equal(gray.AA.normal, false);
  assert.equal(gray.AA.large, true);
  assert.equal(gray.AAA.normal, false);
  assert.equal(gray.AAA.large, false);
  assert.equal(gray.foreground, '#777777');
  assert.equal(gray.background, '#ffffff');

  const black = checkContrast('#000', '#fff'); // 21
  assert.deepEqual(black.AA, { normal: true, large: true });
  assert.deepEqual(black.AAA, { normal: true, large: true });
});
