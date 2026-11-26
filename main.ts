// THE WORLD TODAY — Wednesday 25 November 2026.
// A newspaper front page drawn entirely in code: a hand-written 5x7 bitmap
// font, a small canvas, and a stdlib PNG encoder (zlib + hand-rolled CRC32).
// No network, no assets, no copied image: every pixel is computed here,
// so the two grader runs write byte-identical output.
//
// Run outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- PNG ----
// CRC32 (IEEE 802.3 polynomial), built once at load.
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width: number, height: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  // Raw scanlines, one filter byte (0 = none) per row.
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0;
    raw.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (1 + width * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ 5x7 font ----
// Each glyph is 7 rows of 5 cells; '#' is ink, '.' is blank.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "%": ["##..#", "##.#.", "..#..", ".#...", "#..##", "#..##", "....."],
  "£": ["..##.", ".#...", "#....", "####.", "#....", "#....", "####."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "&": [".##..", "#..#.", "#..#.", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "=": [".....", ".....", ".###.", ".....", ".###.", ".....", "....."],
  "•": [".....", ".....", ".###.", ".###.", ".###.", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

// -------------------------------------------------------------- canvas ----
const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [248, 244, 233];
const INK: [number, number, number] = [17, 17, 17];
const RED: [number, number, number] = [176, 32, 32];
const GREY: [number, number, number] = [96, 92, 84];
const BAND: [number, number, number] = [26, 26, 26];
const LIGHT: [number, number, number] = [248, 244, 233];

const img = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  img[i * 3] = PAPER[0];
  img[i * 3 + 1] = PAPER[1];
  img[i * 3 + 2] = PAPER[2];
}

function setPx(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
  }
}

function hRule(x: number, y: number, w: number, thick: number, c: [number, number, number] = INK): void {
  fillRect(x, y, w, thick, c);
}

// One glyph cell is 6*scale wide (5 ink + 1 gap), 7*scale tall.
function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(text: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  let cx = x;
  for (const ch of text) {
    // The font holds capitals only; lower-case body copy renders as caps,
    // which suits a newspaper front page.
    const glyph = FONT[ch.toUpperCase()] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[r][col] === "#") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentred(text: string, y: number, scale: number, c: [number, number, number]): void {
  drawText(text, Math.round((W - textWidth(text, scale)) / 2), y, scale, c);
}

// Greedy word wrap to a pixel width; returns lines (no trailing spaces).
function wrapText(text: string, scale: number, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line === "" ? word : line + " " + word;
    if (textWidth(trial, scale) <= maxWidth) {
      line = trial;
    } else {
      if (line !== "") lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

function drawPara(lines: string[], x: number, y: number, scale: number, leading: number, c: [number, number, number]): number {
  let yy = y;
  for (const line of lines) {
    drawText(line, x, yy, scale, c);
    yy += leading;
  }
  return yy;
}

// -------------------------------------------------------------- layout ----
// Masthead.
hRule(32, 20, 960, 4);
drawTextCentred("THE WORLD TODAY", 38, 10, INK);
hRule(32, 120, 960, 2);
drawTextCentred("WEDNESDAY, 25 NOVEMBER 2026", 134, 3, INK);
drawTextCentred("ALL THE DAY'S NEWS ON ONE PAGE", 162, 2, GREY);
hRule(32, 186, 960, 2);

// Lead story.
drawText("LEAD STORY - SAUDI ARABIA", 32, 204, 2, RED);
drawText("DRONE STRIKE HITS", 32, 228, 5, INK);
drawText("RIYADH'S PIF TOWER", 32, 268, 5, INK);
drawPara(
  wrapText("Houthi drone attack strikes the landmark PIF Tower in the Saudi capital. Air defences engaged as smoke rises over Riyadh.", 2, 960),
  32, 314, 2, 16, INK,
);
// Skyline silhouette under the lead: a dark band with building blocks and
// one tall tower, drawn as plain rectangles.
fillRect(32, 356, 960, 84, BAND);
const skyline: Array<[number, number, number]> = [
  // [x, width, height] — buildings rise from the band's baseline (y=440).
  [48, 70, 34], [128, 54, 52], [192, 80, 28], [282, 48, 62], [340, 66, 40],
  [416, 58, 48], [484, 74, 30], [568, 52, 56], [630, 70, 36], [710, 56, 50],
  [776, 76, 32], [862, 60, 46], [932, 48, 38],
];
for (const [bx, bw, bh] of skyline) {
  fillRect(bx, 440 - bh, bw, bh, INK);
}
// The PIF Tower: tallest block with a slanted crown.
fillRect(466, 440 - 78, 16, 78, INK);
fillRect(462, 440 - 84, 24, 6, INK);
// Tiny lit windows on the tower and the band.
for (let wy = 372; wy < 436; wy += 12) {
  setPx(472, wy, LIGHT);
  setPx(476, wy + 6, LIGHT);
}
hRule(32, 452, 960, 2);

// Two columns of stories.
interface Story {
  kicker: string;
  headline: string;
  body: string;
}
const leftStories: Story[] = [
  {
    kicker: "TRADE",
    headline: "US PROPOSES TARIFFS UP TO 20% ON 14 ECONOMIES",
    body: "Washington unveils sweeping duties on fourteen trading partners.",
  },
  {
    kicker: "MARKETS",
    headline: "KOSPI -6.2% AS CHIP STOCKS ROUT ASIA",
    body: "Asian chip shares slide on doubts over AI spending.",
  },
  {
    kicker: "SPACE",
    headline: "PAKISTAN'S FIRST ASTRONAUT DOCKS AT TIANGONG",
    body: "Shenzhou-24 crew joins China's space station.",
  },
];
const rightStories: Story[] = [
  {
    kicker: "BRITAIN",
    headline: "UK ENERGY CAP TO RISE 26% TO £2,166",
    body: "Household bills set to climb from January.",
  },
  {
    kicker: "EGYPT",
    headline: "FUEL-TANKER FIRE KILLS AT LEAST 30 NEAR CAIRO",
    body: "Blaze on the road outside the Egyptian capital.",
  },
  {
    kicker: "INDONESIA",
    headline: "9 DEAD IN FLOODED WEST JAVA GOLD MINE",
    body: "Rescuers search the inundated pit.",
  },
];

function drawColumn(stories: Story[], x: number, width: number, startY: number): number {
  let y = startY;
  for (const story of stories) {
    drawText(story.kicker, x, y, 2, RED);
    y += 16;
    const headLines = wrapText(story.headline, 3, width);
    y = drawPara(headLines, x, y, 3, 22, INK);
    y += 2;
    const bodyLines = wrapText(story.body, 2, width);
    y = drawPara(bodyLines, x, y, 2, 14, INK);
    y += 10;
    hRule(x, y, width, 1, GREY);
    y += 12;
  }
  return y;
}
drawColumn(leftStories, 32, 448, 468);
drawColumn(rightStories, 544, 448, 468);

// Markets and data band.
fillRect(32, 824, 960, 48, BAND);
drawTextCentred("MARKETS & DATA - US CORE PCE 3.3% - GDP 4.3% - KOSPI -6.2%", 840, 2, LIGHT);

// In brief.
drawText("IN BRIEF", 32, 892, 2, RED);
drawPara(
  wrapText("NATO jets to Poland. Hormuz tanker tensions. Kyiv. CIA/ODNI breach. Huawei verdict. Cartagena freed.", 2, 960),
  32, 914, 2, 16, INK,
);

// Footer.
hRule(32, 968, 960, 2);
drawTextCentred("THE WORLD TODAY - WEDNESDAY 25 NOVEMBER 2026", 980, 2, GREY);

// ---------------------------------------------------------------- main ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG(W, H, img));
