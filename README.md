# a11y-palette-fixer

WCAG 2.x contrast checker **and** minimal-change color fixer. Zero dependencies, plain ESM JavaScript (Node 18+; the library also runs in browsers).

Most contrast tools only tell you a color pair fails. This one also fixes it: `fixColor` adjusts **only the lightness** of your foreground color (hue and saturation are kept) by binary search, so the corrected color is as close as possible to the original while reaching your target ratio.

## Features

- Parse hex (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, and `{r,g,b}` / `{h,s,l}` objects
- WCAG 2.x relative luminance and contrast ratio
- AA / AAA verdicts for normal and large text
- `fixColor(fg, bg, target)` — minimal lightness change via binary search, tries both directions (darker and lighter) and picks the smaller change
- Honest impossible-target handling: returns the best achievable color with `achievable: false`
- `auditPalette(pairs)` — audit a whole palette and get a fix for every failing pair
- CLI with `check`, `fix`, and `audit` commands

## Install

```sh
npm install a11y-palette-fixer
```

Or just copy `src/index.js` — it has no dependencies.

## Usage

```js
import { contrastRatio, checkContrast, fixColor, auditPalette } from 'a11y-palette-fixer';

contrastRatio('#000000', '#ffffff'); // 21
contrastRatio('#777777', '#ffffff'); // ~4.48

checkContrast('#777777', '#ffffff');
// {
//   foreground: '#777777', background: '#ffffff', ratio: 4.478...,
//   AA:  { normal: false, large: true },
//   AAA: { normal: false, large: false }
// }

fixColor('#777777', '#ffffff', 4.5);
// {
//   color: '#767676', ratio: 4.54..., target: 4.5,
//   achievable: true, changed: true, deltaLightness: 0.0020...,
//   original: '#777777', background: '#ffffff', rgb: { r: 118, g: 118, b: 118 }
// }

auditPalette([
  { name: 'body',  foreground: '#202124', background: '#ffffff' },
  { name: 'muted', foreground: '#9aa0a6', background: '#ffffff' },
]);
// { results: [ { name, foreground, background, ratio, target, pass, AA, AAA, fix }, ... ],
//   total: 2, passing: 1, failing: 1 }
```

### Targets

| Level | Normal text | Large text |
|-------|-------------|------------|
| AA    | 4.5:1       | 3:1        |
| AAA   | 7:1         | 4.5:1      |

Large text means at least 18pt, or 14pt bold. `fixColor` defaults to `4.5` (AA normal). Each palette pair may carry its own `target`, or pass `{ target }` as the second argument to `auditPalette` to set the default.

### Impossible targets

Against some backgrounds a high target cannot be reached by lightness alone (for example 21:1 against mid-gray — even pure black and white fall short). In that case `fixColor` returns the extreme with the best achievable ratio and `achievable: false`, instead of silently returning a color that still fails.

## CLI

```sh
npx a11y-palette-fixer check "#777777" "#ffffff"
# #777777 on #ffffff: 4.48:1
#   AA  normal (>= 4.5): FAIL   large (>= 3):   PASS
#   AAA normal (>= 7):   FAIL   large (>= 4.5): FAIL

npx a11y-palette-fixer fix "#777777" "#ffffff" 4.5
# #777777 on #ffffff -> #767676 (4.54:1, target 4.5:1, lightness change 0.20%)

npx a11y-palette-fixer audit palette.json
```

`palette.json` is a JSON array of `{ "name"?, "foreground", "background", "target"? }` objects. The CLI exits with code `0` when everything passes (or a fix was found), `1` on failure, and `2` on usage errors — handy in CI.

## API

| Function | Description |
|----------|-------------|
| `parseColor(input)` | Parse hex/rgb/hsl string or object into `{r, g, b}` (0–255) |
| `toHex({r,g,b})` | Format as `#rrggbb` |
| `rgbToHsl({r,g,b})` / `hslToRgb(h, s, l)` | Color space conversion (h in degrees, s/l 0–1) |
| `relativeLuminance(color)` | WCAG 2.x relative luminance, 0–1 |
| `contrastRatio(a, b)` | Contrast ratio, 1–21, order-independent |
| `checkContrast(fg, bg)` | Ratio plus AA/AAA verdicts for normal/large text |
| `fixColor(fg, bg, target = 4.5)` | Closest same-hue/saturation color reaching `target` |
| `auditPalette(pairs, { target }?)` | Report with a fix for every failing pair |
| `WCAG_THRESHOLDS` | `{ AA: {normal, large}, AAA: {normal, large} }` |

## Development

```sh
npm test          # node --test, no dev dependencies needed
node examples/demo.mjs
```

## ملخص بالعربية

**a11y-palette-fixer** أداة صغيرة بدون أي مكتبات خارجية لفحص تباين الألوان وفق معايير WCAG 2.x وإصلاح الألوان التي لا تحقق التباين المطلوب. على عكس أدوات الفحص التي تخبرك فقط بأن اللون «فاشل»، تقوم هذه الأداة بتعديل **إضاءة اللون فقط** (مع الحفاظ على درجته وتشبّعه) باستخدام البحث الثنائي، بحيث يكون اللون المُصلَح أقرب ما يمكن إلى اللون الأصلي مع تحقيق نسبة التباين المطلوبة (مثلًا 4.5:1 لمستوى AA). كما تدعم فحص لوحة ألوان كاملة دفعة واحدة مع اقتراح إصلاح لكل زوج ألوان فاشل، وتتوفر كواجهة سطر أوامر (CLI) يمكن استخدامها في أنظمة التكامل المستمر (CI). إذا كان الهدف مستحيلًا على خلفية معينة، تُرجع الأداة أفضل لون ممكن مع توضيح صريح بأن الهدف غير قابل للتحقيق.

## License

MIT © Islam Shaaban
