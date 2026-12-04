import type { Pokemon } from "./api";
import { cheatSheet, tagsOf, type CheatRow, type Tag } from "./cheat";
import type { Analysis } from "./api";
import { spriteUrls } from "./sprite";
import { typeColor } from "./types";

// 치트시트를 그림 한 장으로 그린다. 화면 테마와 상관없이 늘 밝은 바탕(저장해서 어디서든 읽히게).
// 스프라이트는 PokeAPI(raw.githubusercontent)에서 받으며 CORS가 열려 있어 캔버스를 더럽히지 않는다.

const W = 360;
const SCALE = 3;
const PAD = 16;
const ROW_H = 76;
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const INK = "#18181b";
const MUTED = "#71717a";
const LINE = "#e4e4e7";
const GOOD = "#047857";
const ATTACK = "#0369a1";

const font = (weight: number, px: number) => `${weight} ${px}px ${FONT}`;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadSprite(p: Pokemon): Promise<HTMLImageElement | null> {
  for (const url of spriteUrls(p.id, p.species_id)) {
    const img = await loadImage(url);
    if (img) return img;
  }
  return null;
}

function readable(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return lum > 0.55 ? INK : "#ffffff";
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function pill(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = readable(color);
  ctx.font = font(600, 12);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic"; // 다음에 그리는 글자가 기준선을 물려받지 않게
}

/** 스프라이트마다 여백이 달라 이름과의 간격이 들쭉날쭉해진다. 투명 여백을 잘라 낸 몸통을 상자 가운데에 맞춰 그린다. */
const bounds = new WeakMap<HTMLImageElement, { sx: number; sy: number; sw: number; sh: number }>();
function contentBox(img: HTMLImageElement) {
  let b = bounds.get(img);
  if (b) return b;
  b = { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight };
  try {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3]! > 16) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 >= 0) b = { sx: x0, sy: y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1 };
  } catch {
    /* 픽셀을 못 읽으면 통째로 그린다 */
  }
  bounds.set(img, b);
  return b;
}

function sprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, size: number) {
  if (img) {
    const { sx, sy, sw, sh } = contentBox(img);
    const k = Math.min(size / sw, size / sh);
    const w = sw * k;
    const h = sh * k;
    ctx.imageSmoothingEnabled = false; // 픽셀 스프라이트라 번지지 않게
    ctx.drawImage(img, sx, sy, sw, sh, x + (size - w) / 2, y + (size - h) / 2, w, h);
    ctx.imageSmoothingEnabled = true;
    return;
  }
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

// lucide의 shield / sword 아이콘(24×24, 선 2). 캔버스는 SVG 요소를 못 쓰니 경로만 옮겼다.
const ICON = {
  def: ["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"],
  atk: ["m11 19-6-6", "m5 21-2-2", "m8 16-4 4", "M9.5 17.5 20.414 6.586A2 2 0 0021 5.172V3h-2.172a2 2 0 00-1.414.586L6.5 14.5"],
} as const;
const SIDE = {
  def: { label: "방어", bg: "#d1fae5", fg: GOOD },
  atk: { label: "공격", bg: "#e0f2fe", fg: ATTACK },
} as const;

/** 방어/공격 줄 앞의 칩(아이콘 + 글자). 차지한 너비를 돌려준다 */
function sideChip(ctx: CanvasRenderingContext2D, kind: "def" | "atk", x: number, y: number): number {
  const { label, bg, fg } = SIDE[kind];
  ctx.font = font(700, 10.5);
  const w = 8 + 12 + 4 + Math.ceil(ctx.measureText(label).width) + 8;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, 22, 6);
  ctx.fill();
  ctx.save();
  ctx.translate(x + 8, y + 5);
  ctx.scale(12 / 24, 12 / 24);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of ICON[kind]) ctx.stroke(new Path2D(d));
  ctx.restore();
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + 8 + 12 + 4, y + 11.5);
  ctx.textBaseline = "alphabetic";
  return w;
}

const TAG_STYLE: Record<Tag["kind"], { bg: string; fg: string }> = {
  defense: { bg: "#d1fae5", fg: GOOD },
  plain: { bg: "#f4f4f5", fg: MUTED },
};

/** 작은 알약 하나를 그리고 차지한 너비를 돌려준다 */
function tagPill(ctx: CanvasRenderingContext2D, tag: Tag, x: number, y: number): number {
  ctx.font = font(600, 9.5);
  const w = Math.ceil(ctx.measureText(tag.label).width) + 8;
  const { bg, fg } = TAG_STYLE[tag.kind];
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, 15, 7.5);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(tag.label, x + 4, y + 8);
  ctx.textBaseline = "alphabetic";
  return w;
}

export interface SheetInput {
  name: string;
  analysis: Analysis;
}

export async function renderCheatSheet({ name, analysis }: SheetInput): Promise<HTMLCanvasElement> {
  const rows = cheatSheet(analysis);
  const team = analysis.team;

  const sprites = new Map<number, HTMLImageElement | null>();
  await Promise.all(
    team.map(async (p) => {
      sprites.set(p.id, await loadSprite(p));
    }),
  );

  // 캔버스에 쓸 글자의 글꼴(동적 서브셋)을 먼저 받아 둔다. 안 받으면 첫 그림에 대체 글꼴로 나온다.
  const sample = `방어공격맞아도 괜찮은 팀원효과적으로 치는 팀원없음${name}${team.map((p) => p.name).join("")}${rows.map((r) => r.type).join("")}상대 타입별 내보낼 포켓몬무효반감공격 유리추천 없음피하기 poketry.tyange.com0123456789`;
  try {
    await Promise.all([400, 600, 700].map((w) => document.fonts.load(font(w, 14), sample)));
  } catch {
    /* 글꼴을 못 받아도 대체 글꼴로 그린다 */
  }

  const headH = 148;
  const footH = 40;
  const H = headH + rows.length * ROW_H + footH;
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // 머리: 이름 + 팀원 + 범례
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.font = font(700, 20);
  ctx.fillText(fit(ctx, name, W - PAD * 2), PAD, 34);
  ctx.fillStyle = MUTED;
  ctx.font = font(400, 12);
  ctx.fillText("상대 타입별 방어·공격 팀원", PAD, 54);
  team.forEach((p, i) => {
    sprite(ctx, sprites.get(p.id) ?? null, PAD + i * 54, 62, 48);
  });

  // 범례
  ctx.font = font(400, 10.5);
  const legendY = headH - 12;
  let lx = PAD;
  for (const [kind, text] of [["def", "맞아도 괜찮은 팀원"], ["atk", "효과적으로 치는 팀원"]] as const) {
    lx += sideChip(ctx, kind, lx, legendY - 11) + 5;
    ctx.fillStyle = MUTED;
    ctx.font = font(400, 10.5);
    ctx.fillText(text, lx, legendY);
    lx += ctx.measureText(text).width + 14;
  }

  // 행: 타입 하나에 방어 줄, 공격 줄
  const chipX = 70;
  const slotX = 126;
  const slotW = 74;
  const noOne = (x: number, yc: number) => {
    ctx.fillStyle = "#a1a1aa";
    ctx.font = font(500, 11);
    ctx.fillText("없음", x, yc + 4);
  };
  rows.forEach((row: CheatRow, i: number) => {
    const y = headH + i * ROW_H;
    if (i % 2 === 0) {
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(0, y, W, ROW_H);
    }
    ctx.fillStyle = LINE;
    ctx.fillRect(0, y, W, 0.5);
    pill(ctx, row.type, PAD, y + ROW_H / 2 - 11, 46, 22, typeColor(row.type));

    const defY = y + 20;
    sideChip(ctx, "def", chipX, defY - 11);
    if (!row.defs.length) noOne(slotX, defY);
    row.defs.forEach((pick, j) => {
      const x = slotX + j * slotW;
      sprite(ctx, sprites.get(pick.pokemon.id) ?? null, x, defY - 14, 28);
      ctx.fillStyle = INK;
      ctx.font = font(600, 10.5);
      ctx.fillText(fit(ctx, pick.pokemon.name, slotW - 34), x + 31, defY - 2);
      let tx = x + 31;
      for (const tag of tagsOf(pick)) tx += tagPill(ctx, tag, tx, defY + 2) + 3;
    });

    const atkY = y + 56;
    sideChip(ctx, "atk", chipX, atkY - 11);
    if (!row.atks.length) noOne(slotX, atkY);
    row.atks.forEach((pick, j) => {
      const x = slotX + j * slotW;
      sprite(ctx, sprites.get(pick.pokemon.id) ?? null, x, atkY - 14, 28);
      ctx.fillStyle = INK;
      ctx.font = font(600, 10.5);
      ctx.fillText(fit(ctx, pick.pokemon.name, slotW - 34), x + 31, atkY + 4);
    });
  });

  ctx.fillStyle = LINE;
  ctx.fillRect(0, headH + rows.length * ROW_H, W, 0.5);
  ctx.fillStyle = MUTED;
  ctx.font = font(400, 10.5);
  ctx.fillText("poketry.tyange.com", PAD, H - 16);
  ctx.textAlign = "right";
  ctx.fillText(new Date().toLocaleDateString("ko-KR"), W - PAD, H - 16);
  ctx.textAlign = "left";
  return canvas;
}

export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지를 만들지 못했어요."))), "image/png"));
}
