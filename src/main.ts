import { parseFont } from "./parseFont";
import "./style.css";

const CANVAS_SCALE = 0.3;

const GLYPH_OUTLINE_COLOR = "oklch(92.9% 0.013 255.508)";
const GLYPH_OUTLINE_WIDTH = 2;
const GLYPH_POINT_RADIUS = 3;

interface AppState {
  charCode: number
}

let parsedFont: ReturnType<typeof parseFont> | null = null;
let state: AppState = {
  charCode: 'A'.charCodeAt(0)
}

function pointToCanvas(pt: { x: number, y: number }): { x: number, y: number } {
  return {
    x: 100 + pt.x * CANVAS_SCALE,
    y: 300 - pt.y * CANVAS_SCALE
  }
}

function redraw() {
  const canvas = document.getElementById('canvas')! as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!parsedFont) return;

  const { charCodeToGlyphIdx, glyphs } = parsedFont;

  const glyphIndex = charCodeToGlyphIdx(state.charCode);
  const glyph = glyphs[glyphIndex];

  ctx.fillStyle = GLYPH_OUTLINE_COLOR;
  for (const pt of glyph.points) {
    const ptCanvas = pointToCanvas(pt);
    ctx.fillRect(
      ptCanvas.x - GLYPH_POINT_RADIUS,
      ptCanvas.y - GLYPH_POINT_RADIUS,
      2 * GLYPH_POINT_RADIUS,
      2 * GLYPH_POINT_RADIUS
    );
  }

  ctx.strokeStyle = GLYPH_OUTLINE_COLOR;
  ctx.lineWidth = GLYPH_OUTLINE_WIDTH;

  for (const contour of glyph.contours) {
    for (let i = 0; i < contour.length; i++) {
      const pt1 = contour[i];
      const pt2 = contour[(i + 1) % contour.length];
      const pt1Canvas = pointToCanvas(pt1);
      const pt2Canvas = pointToCanvas(pt2);
      ctx.beginPath();
      ctx.moveTo(pt1Canvas.x, pt1Canvas.y);
      ctx.lineTo(pt2Canvas.x, pt2Canvas.y);
      ctx.stroke();
    }
  }
}

async function main() {
  const response = await fetch('NotoSans-Regular.ttf');
  const arrayBuffer = await response.arrayBuffer();

  parsedFont = parseFont(arrayBuffer);

  const inputElem = document.getElementById("input")! as HTMLInputElement;
  inputElem.addEventListener('input', (e) => {
    const value = inputElem.value;
    if (value.length === 1) {
      state.charCode = value.charCodeAt(0);
      redraw();
    }
  });

  redraw();
}

main();