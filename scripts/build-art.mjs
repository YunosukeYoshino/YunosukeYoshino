import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "assets");

const loadFont = (pkg, file) =>
  opentype.parse(readFileSync(require.resolve(`${pkg}/files/${file}`)));

const fonts = {
  display: loadFont("@fontsource/space-grotesk", "space-grotesk-latin-700-normal.woff"),
  body: loadFont("@fontsource/space-grotesk", "space-grotesk-latin-400-normal.woff"),
  mono: loadFont("@fontsource/jetbrains-mono", "jetbrains-mono-latin-500-normal.woff"),
};

const themes = {
  light: { fg: "#1f2328", muted: "#656d76", accent: "#8250df" },
  dark: { fg: "#e6edf3", muted: "#9198a1", accent: "#a371f7" },
};

const canvas = { width: 840, height: 250, safeWidth: 800 };

const content = {
  prompt: "$ whoami",
  name: "Yunosuke Yoshino",
  tagline: "Software Engineer \u00b7 building UIs and AI agents",
};

const round = (n) => Math.round(n * 100) / 100;

const glyphsOf = (font, text, size, centerX, baseline) => {
  const width = font.getAdvanceWidth(text, size);
  if (width > canvas.safeWidth) {
    throw new Error(`"${text}" is ${round(width)}px wide, exceeds safe width ${canvas.safeWidth}px`);
  }
  const glyphs = [];
  font.forEachGlyph(text, centerX - width / 2, baseline, size, {}, (glyph, x, y, fontSize) => {
    const d = glyph.getPath(x, y, fontSize).toPathData({ decimalPlaces: 1, flipY: false });
    if (d) glyphs.push(d);
  });
  return { glyphs, left: centerX - width / 2, right: centerX + width / 2 };
};

const timeline = {
  promptStart: 0.2,
  promptStep: 0.07,
  nameStart: 1.0,
  nameStep: 0.045,
  taglineAt: 1.9,
  underlineAt: 2.1,
  waveStart: 5.0,
  waveCycle: 9,
};

const s = (n) => `${round(n)}s`;

const buildHero = (theme) => {
  const cx = canvas.width / 2;
  const prompt = glyphsOf(fonts.mono, content.prompt, 18, cx, 44);
  const name = glyphsOf(fonts.display, content.name, 76, cx, 136);
  const tagline = glyphsOf(fonts.body, content.tagline, 26, cx, 190);

  const promptPaths = prompt.glyphs
    .map((d, i) => `<path class="type" style="animation-delay:${s(timeline.promptStart + i * timeline.promptStep)}" d="${d}"/>`)
    .join("");

  const namePaths = name.glyphs
    .map((d, i) => {
      const rise = s(timeline.nameStart + i * timeline.nameStep);
      const wave = s(timeline.waveStart + i * timeline.nameStep);
      return `<path class="glyph" style="animation-delay:${rise},${wave}" d="${d}"/>`;
    })
    .join("");

  const underlineWidth = 120;
  const underline = `M${round(cx - underlineWidth / 2)} 222H${round(cx + underlineWidth / 2)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}" role="img" aria-labelledby="t d">
<title id="t">${content.name}</title>
<desc id="d">${content.tagline}</desc>
<style>
.prompt{fill:${theme.muted}}
.name{fill:${theme.fg}}
.tagline{fill:${theme.muted}}
.caret{fill:${theme.accent}}
.underline{stroke:${theme.accent};stroke-width:3;stroke-linecap:round;fill:none;stroke-dasharray:${underlineWidth};stroke-dashoffset:0}
.type{animation:type .01s steps(1) both}
.glyph{transform-box:fill-box;transform-origin:50% 100%;animation:rise .7s cubic-bezier(.2,.8,.2,1) both,wave ${timeline.waveCycle}s ease-in-out infinite}
.tagline{animation:fade .8s ease-out ${s(timeline.taglineAt)} both}
.underline{animation:draw .9s cubic-bezier(.6,0,.2,1) ${s(timeline.underlineAt)} both}
.caret{animation:blink 1.1s steps(1) ${s(timeline.nameStart)} infinite both}
@keyframes type{from{opacity:0}to{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes wave{0%,8%,100%{transform:none}3%{transform:translateY(-10px)}}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes draw{from{stroke-dashoffset:${underlineWidth}}to{stroke-dashoffset:0}}
@keyframes blink{0%{opacity:1}50%{opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<g class="prompt">${promptPaths}</g>
<g class="name">${namePaths}</g>
<rect class="caret" x="${round(name.right + 10)}" y="80" width="6" height="62" rx="1"/>
<g class="tagline"><path d="${tagline.glyphs.join("")}"/></g>
<path class="underline" d="${underline}"/>
</svg>
`;
};

mkdirSync(outDir, { recursive: true });
for (const [mode, theme] of Object.entries(themes)) {
  writeFileSync(join(outDir, `hero-${mode}.svg`), buildHero(theme));
}
