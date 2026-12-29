import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  contrastRatio,
  fixColor,
  auditPalette,
  rgbToHsl,
  parseColor,
} from '../src/index.js';

test('fixColor darkens #777777 on white to reach AA 4.5', () => {
  const result = fixColor('#777777', '#ffffff', 4.5);
  assert.equal(result.achievable, true);
  assert.equal(result.changed, true);
  assert.ok(result.ratio >= 4.5, `ratio ${result.ratio} should be >= 4.5`);
  assert.ok(contrastRatio(result.color, '#ffffff') >= 4.5);
});

test('fixColor changes minimally: one step lighter would fail', () => {
  const result = fixColor('#777777', '#ffffff', 4.5);
  // The minimal gray passing AA on white is #767676; the fix must land
  // on (or extremely near) it, not overshoot to a much darker color.
  assert.ok(
    result.deltaLightness < 0.01,
    `deltaLightness ${result.deltaLightness} should be tiny for #777777 -> AA`,
  );
  const { r, g, b } = parseColor(result.color);
  assert.ok(r >= 0x74 && r <= 0x77, `channel ${r} should be near 0x76`);
  assert.equal(r, g);
  assert.equal(g, b);
});

test('fixColor returns the color unchanged when it already passes', () => {
  const result = fixColor('#000000', '#ffffff', 4.5);
  assert.equal(result.color, '#000000');
  assert.equal(result.changed, false);
  assert.equal(result.deltaLightness, 0);
  assert.equal(result.achievable, true);
});

test('fixColor lightens dark text on a dark background', () => {
  const result = fixColor('#333333', '#000000', 4.5);
  assert.equal(result.achievable, true);
  assert.ok(result.ratio >= 4.5);
  assert.ok(parseColor(result.color).r > 0x33, 'should have lightened');
});

test('fixColor keeps hue and saturation', () => {
  const original = '#e57373'; // a soft red, fails AA on white
  assert.ok(contrastRatio(original, '#ffffff') < 4.5);
  const result = fixColor(original, '#ffffff', 4.5);
  assert.ok(result.ratio >= 4.5);
  const before = rgbToHsl(parseColor(original));
  const after = rgbToHsl(parseColor(result.color));
  assert.ok(Math.abs(after.h - before.h) < 2, `hue ${before.h} -> ${after.h}`);
  assert.ok(Math.abs(after.s - before.s) < 0.02, `saturation ${before.s} -> ${after.s}`);
  assert.ok(after.l < before.l, 'lightness should decrease on white');
});

test('fixColor picks the nearer direction (minimal delta)', () => {
  // Mid-gray background: both black-ish and white-ish extremes can reach
  // 3:1. A foreground slightly lighter than the background should be
  // lightened (small move), not darkened all the way down.
  const result = fixColor('#8a8a8a', '#767676', 3);
  assert.equal(result.achievable, true);
  assert.ok(result.ratio >= 3);
  assert.ok(
    parseColor(result.color).r > 0x8a,
    `expected lightening, got ${result.color}`,
  );
});

test('fixColor reaches AAA 7:1 when asked', () => {
  const result = fixColor('#777777', '#ffffff', 7);
  assert.equal(result.achievable, true);
  assert.ok(result.ratio >= 7);
});

test('fixColor reports impossible targets honestly', () => {
  // Against a mid-gray background, even black/white cannot reach 21:1.
  const result = fixColor('#808080', '#777777', 21);
  assert.equal(result.achievable, false);
  assert.ok(result.ratio < 21);
  // It still returns the best achievable extreme.
  assert.ok(['#000000', '#ffffff'].includes(result.color));
  assert.ok(result.ratio >= contrastRatio('#000000', '#777777') - 0.01);
});

test('fixColor rejects nonsensical targets', () => {
  assert.throws(() => fixColor('#000', '#fff', 1), RangeError);
  assert.throws(() => fixColor('#000', '#fff', 0), RangeError);
});

test('auditPalette reports pass/fail and fixes for failing pairs', () => {
  const report = auditPalette([
    { name: 'body', foreground: '#222222', background: '#ffffff' },
    { name: 'muted', foreground: '#999999', background: '#ffffff' },
    { name: 'hero', fg: '#ffffff', bg: '#1a73e8', target: 3 },
  ]);
  assert.equal(report.total, 3);
  assert.equal(report.passing + report.failing, 3);

  const [body, muted, hero] = report.results;
  assert.equal(body.pass, true);
  assert.equal(body.fix, null);

  assert.equal(muted.pass, false);
  assert.ok(muted.fix);
  assert.equal(muted.fix.achievable, true);
  assert.ok(contrastRatio(muted.fix.color, '#ffffff') >= 4.5);

  assert.equal(hero.target, 3);
  assert.equal(typeof hero.ratio, 'number');
  assert.ok('AA' in hero && 'AAA' in hero);
});

test('auditPalette honors a default target option', () => {
  const report = auditPalette(
    [{ foreground: '#777777', background: '#ffffff' }],
    { target: 3 },
  );
  assert.equal(report.results[0].pass, true); // 4.48 >= 3
  assert.equal(report.results[0].name, 'pair-1');
});

test('auditPalette validates its input', () => {
  assert.throws(() => auditPalette('nope'), TypeError);
  assert.throws(() => auditPalette([{ foreground: '#fff' }]), TypeError);
});
