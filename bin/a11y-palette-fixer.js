#!/usr/bin/env node
/**
 * a11y-palette-fixer CLI
 *
 * Usage:
 *   a11y-palette-fixer check <foreground> <background>
 *   a11y-palette-fixer fix <foreground> <background> [target]
 *   a11y-palette-fixer audit <file.json> [target]
 *
 * The audit file is a JSON array of { "name"?, "foreground", "background", "target"? }.
 * Exit code: 0 when everything passes (or a fix was found), 1 otherwise, 2 on usage errors.
 */
import { readFileSync } from 'node:fs';
import { checkContrast, fixColor, auditPalette } from '../src/index.js';

const USAGE = `a11y-palette-fixer — WCAG contrast checker + minimal-change color fixer

Usage:
  a11y-palette-fixer check <foreground> <background>
  a11y-palette-fixer fix <foreground> <background> [target]
  a11y-palette-fixer audit <file.json> [target]

Colors: #rgb, #rrggbb, rgb(r, g, b), hsl(h, s%, l%)
Target: contrast ratio to reach (default 4.5 = WCAG AA normal text)

Examples:
  a11y-palette-fixer check "#777777" "#ffffff"
  a11y-palette-fixer fix "#777777" "#ffffff" 4.5
  a11y-palette-fixer audit palette.json
`;

const fmt = (n) => n.toFixed(2);
const verdict = (ok) => (ok ? 'PASS' : 'FAIL');

function cmdCheck(fg, bg) {
  const r = checkContrast(fg, bg);
  console.log(`${r.foreground} on ${r.background}: ${fmt(r.ratio)}:1`);
  console.log(`  AA  normal (>= 4.5): ${verdict(r.AA.normal)}   large (>= 3):   ${verdict(r.AA.large)}`);
  console.log(`  AAA normal (>= 7):   ${verdict(r.AAA.normal)}   large (>= 4.5): ${verdict(r.AAA.large)}`);
  return r.AA.normal ? 0 : 1;
}

function cmdFix(fg, bg, targetArg) {
  const target = targetArg === undefined ? 4.5 : Number(targetArg);
  const r = fixColor(fg, bg, target);
  if (!r.changed && r.achievable) {
    console.log(`${r.original} on ${r.background} already passes: ${fmt(r.ratio)}:1 (target ${target}:1)`);
    return 0;
  }
  if (!r.achievable) {
    console.log(
      `${r.original} on ${r.background} cannot reach ${target}:1 by lightness alone. ` +
      `Best achievable: ${r.color} at ${fmt(r.ratio)}:1`,
    );
    return 1;
  }
  console.log(
    `${r.original} on ${r.background} -> ${r.color} ` +
    `(${fmt(r.ratio)}:1, target ${target}:1, lightness change ${fmt(r.deltaLightness * 100)}%)`,
  );
  return 0;
}

function cmdAudit(file, targetArg) {
  const pairs = JSON.parse(readFileSync(file, 'utf8'));
  const options = targetArg === undefined ? {} : { target: Number(targetArg) };
  const report = auditPalette(pairs, options);
  for (const r of report.results) {
    const line = `${verdict(r.pass)}  ${r.name}: ${r.foreground} on ${r.background} = ${fmt(r.ratio)}:1 (target ${r.target}:1)`;
    console.log(line);
    if (!r.pass && r.fix) {
      console.log(
        r.fix.achievable
          ? `      fix: ${r.fix.color} (${fmt(r.fix.ratio)}:1)`
          : `      fix: impossible by lightness alone; best ${r.fix.color} (${fmt(r.fix.ratio)}:1)`,
      );
    }
  }
  console.log(`\n${report.passing}/${report.total} pairs pass, ${report.failing} fail.`);
  return report.failing === 0 ? 0 : 1;
}

function main(argv) {
  const [command, ...args] = argv;
  try {
    switch (command) {
      case 'check':
        if (args.length !== 2) throw new Error('check needs <foreground> <background>');
        return cmdCheck(args[0], args[1]);
      case 'fix':
        if (args.length < 2 || args.length > 3) throw new Error('fix needs <foreground> <background> [target]');
        return cmdFix(args[0], args[1], args[2]);
      case 'audit':
        if (args.length < 1 || args.length > 2) throw new Error('audit needs <file.json> [target]');
        return cmdAudit(args[0], args[1]);
      case '--help':
      case '-h':
      case 'help':
      case undefined:
        console.log(USAGE);
        return command === undefined ? 2 : 0;
      default:
        console.error(`Unknown command: ${command}\n`);
        console.error(USAGE);
        return 2;
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
