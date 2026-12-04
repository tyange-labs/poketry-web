import type { Pokemon } from "./api";
import { cheatSheet, tagOf, type CheatRow } from "./cheat";
import type { Analysis } from "./api";
import { spriteUrls } from "./sprite";
import { typeColor } from "./types";

// 치트시트를 그림 한 장으로 그린다. 화면 테마와 상관없이 늘 밝은 바탕(저장해서 어디서든 읽히게).
// 스프라이트는 PokeAPI(raw.githubusercontent)에서 받으며 CORS가 열려 있어 캔버스를 더럽히지 않는다.

const W = 360;
const SCALE = 3;
const PAD = 16;
const ROW_H = 52;
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const INK = "#18181b";
const MUTED = "#71717a";
const LINE = "#e4e4e7";
const GOOD = "#047857";
const ATTACK = "#0369a1";
const BAD = "#b91c1c";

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
}

function sprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, size: number) {
  if (img) {
    ctx.imageSmoothingEnabled = false; // 픽셀 스프라이트라 번지지 않게
    ctx.drawImage(img, x, y, size, size);
    ctx.imageSmoothingEnabled = true;
    return;
  }
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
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
  const sample = `${name}${team.map((p) => p.name).join("")}${rows.map((r) => r.type).join("")}상대 타입별 내보낼 포켓몬무효반감공격 유리추천 없음피하기 poketry.tyange.com0123456789`;
  try {
    await Promise.all([400, 600, 700].map((w) => document.fonts.load(font(w, 14), sample)));
  } catch {
    /* 글꼴을 못 받아도 대체 글꼴로 그린다 */
  }

  const headH = 134;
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
  ctx.fillText("상대 타입별 내보낼 포켓몬", PAD, 54);
  team.forEach((p, i) => {
    sprite(ctx, sprites.get(p.id) ?? null, PAD + i * 54 - 4, 62, 52);
  });

  // 범례
  ctx.font = font(400, 10.5);
  const legendY = headH - 6;
  let lx = PAD;
  for (const [label, color] of [["무효·반감", GOOD], ["공격 유리", ATTACK], ["피하기", BAD]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx + 3, legendY - 3.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.fillText(label, lx + 10, legendY);
    lx += 10 + ctx.measureText(label).width + 14;
  }

  // 행
  const slotX = 84;
  const slotW = 86;
  rows.forEach((row: CheatRow, i: number) => {
    const y = headH + i * ROW_H;
    if (i % 2 === 0) {
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(0, y, W, ROW_H);
    }
    ctx.fillStyle = LINE;
    ctx.fillRect(0, y, W, 0.5);
    pill(ctx, row.type, PAD, y + ROW_H / 2 - 11, 56, 22, typeColor(row.type));

    if (row.picks.length) {
      row.picks.forEach((pick, j) => {
        const x = slotX + j * slotW;
        sprite(ctx, sprites.get(pick.pokemon.id) ?? null, x, y + 6, 40);
        ctx.fillStyle = INK;
        ctx.font = font(600, 11.5);
        ctx.fillText(fit(ctx, pick.pokemon.name, slotW - 46), x + 40, y + ROW_H / 2 - 1);
        ctx.font = font(500, 10);
        ctx.fillStyle = pick.defense === "immune" || pick.defense === "resist" ? GOOD : ATTACK;
        ctx.fillText(fit(ctx, tagOf(pick), slotW - 46), x + 40, y + ROW_H / 2 + 12);
      });
    } else {
      ctx.fillStyle = MUTED;
      ctx.font = font(500, 11.5);
      ctx.fillText("마땅한 포켓몬 없음", slotX, y + ROW_H / 2 + (row.avoid.length ? -3 : 4));
      if (row.avoid.length) {
        ctx.fillStyle = BAD;
        ctx.font = font(400, 10.5);
        ctx.fillText(fit(ctx, `피하기 ${row.avoid.map((p) => p.name).join(", ")}`, W - slotX - PAD), slotX, y + ROW_H / 2 + 12);
      }
    }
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
