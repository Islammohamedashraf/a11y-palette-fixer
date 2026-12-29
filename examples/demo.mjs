// Demo: check, fix, and audit a small palette.
// Run with: node examples/demo.mjs
import { checkContrast, fixColor, auditPalette } from '../src/index.js';

const fmt = (n) => n.toFixed(2);

console.log('== Check ==');
const check = checkContrast('#777777', '#ffffff');
console.log(
  `#777777 on #ffffff = ${fmt(check.ratio)}:1 | ` +
  `AA normal: ${check.AA.normal ? 'PASS' : 'FAIL'}, ` +
  `AA large: ${check.AA.large ? 'PASS' : 'FAIL'}, ` +
  `AAA normal: ${check.AAA.normal ? 'PASS' : 'FAIL'}`,
);

console.log('\n== Fix (minimal lightness change, hue/saturation kept) ==');
for (const [fg, bg, target] of [
  ['#777777', '#ffffff', 4.5],
  ['#e57373', '#ffffff', 4.5],
  ['#5f6368', '#202124', 4.5],
]) {
  const fix = fixColor(fg, bg, target);
  console.log(
    `${fg} on ${bg} -> ${fix.color} (${fmt(fix.ratio)}:1, ` +
    `lightness change ${fmt(fix.deltaLightness * 100)}%)`,
  );
}

console.log('\n== Audit a palette ==');
const report = auditPalette([
  { name: 'body text', foreground: '#202124', background: '#ffffff' },
  { name: 'muted text', foreground: '#9aa0a6', background: '#ffffff' },
  { name: 'primary button', foreground: '#ffffff', background: '#1a73e8' },
  { name: 'footer', foreground: '#80868b', background: '#202124' },
]);
for (const r of report.results) {
  console.log(
    `${r.pass ? 'PASS' : 'FAIL'}  ${r.name}: ${r.foreground} on ${r.background} = ${fmt(r.ratio)}:1` +
    (r.fix ? `  -> fix ${r.fix.color} (${fmt(r.fix.ratio)}:1)` : ''),
  );
}
console.log(`\n${report.passing}/${report.total} pairs pass WCAG AA (4.5:1).`);
