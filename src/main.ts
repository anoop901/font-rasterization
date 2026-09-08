import type { Vector } from "./geometry";
import { parseFont } from "./parseFont";
import { calculateWindingNumber } from "./rasterization";
import "./style.css";

const GLYPH_OUTLINE_COLOR = "oklch(92.9% 0.013 255.508)";
const GLYPH_OUTLINE_WIDTH = 2;
const GLYPH_POINT_RADIUS = 3;

const GRID_TO_CANVAS_PX = 10;
const PIXEL_OFF_COLOR = "oklch(27.9% 0.077 45.635)";
const PIXEL_ON_COLOR = "oklch(92.4% 0.12 95.746)";
const PIXEL_SCALE = 0.9;

interface AppState {
  charCode: number,
  fontSize: number,
  mousePos: Vector,
}

let parsedFont: ReturnType<typeof parseFont> | null = null;
let state: AppState = {
  charCode: 'A'.charCodeAt(0),
  fontSize: 32,
  mousePos: { x: 0, y: 0 }
}

function glyphPointToGrid(pt: { x: number, y: number }): { x: number, y: number } {
  if (!parsedFont) throw new Error("parse font before calling pointToGrid");
  return {
    x: 10 + pt.x / parsedFont.unitsPerEm * state.fontSize,
    y: 30 - pt.y / parsedFont.unitsPerEm * state.fontSize,
  }
}

function gridToCanvas(pt: { x: number, y: number }): { x: number, y: number } {
  return {
    x: pt.x * GRID_TO_CANVAS_PX,
    y: pt.y * GRID_TO_CANVAS_PX,
  }
}

function canvasToGrid(pt: { x: number, y: number }): { x: number, y: number } {
  return {
    x: pt.x / GRID_TO_CANVAS_PX,
    y: pt.y / GRID_TO_CANVAS_PX,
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

  const PIXELS_PER_WIDTH = Math.ceil(canvas.width / GRID_TO_CANVAS_PX);
  const PIXELS_PER_HEIGHT = Math.ceil(canvas.height / GRID_TO_CANVAS_PX);

  const scaledContours = glyph.contours.map(contour => contour.map(glyphPointToGrid));

  // Draw rendered pixel grid
  for (let x = 0; x < PIXELS_PER_WIDTH; x++) {
    for (let y = 0; y < PIXELS_PER_HEIGHT; y++) {
      const gridCenter = { x: x + 0.5, y: y + 0.5 };
      const gridCenterCanvas = gridToCanvas(gridCenter);
      const windingNumber = calculateWindingNumber(scaledContours, gridCenter);
      ctx.fillStyle = windingNumber === 0 ? PIXEL_OFF_COLOR : PIXEL_ON_COLOR;
      ctx.beginPath();
      ctx.arc(
        gridCenterCanvas.x,
        gridCenterCanvas.y,
        GRID_TO_CANVAS_PX / 2 * PIXEL_SCALE,
        0,
        2 * Math.PI,
      )
      ctx.fill();
    }
  }

  ctx.fillStyle = GLYPH_OUTLINE_COLOR;
  for (const pt of glyph.points) {
    const ptCanvas = gridToCanvas(glyphPointToGrid(pt));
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
      const pt1Canvas = gridToCanvas(glyphPointToGrid(pt1));
      const pt2Canvas = gridToCanvas(glyphPointToGrid(pt2));
      ctx.beginPath();
      ctx.moveTo(pt1Canvas.x, pt1Canvas.y);
      ctx.lineTo(pt2Canvas.x, pt2Canvas.y);
      ctx.stroke();
    }
  }

  // // Display ray from left of screen
  // ctx.strokeStyle = PIXEL_ON_COLOR;
  // ctx.lineWidth = 1;
  // const mousePosCanvas = gridToCanvas(state.mousePos);
  // ctx.beginPath();
  // ctx.moveTo(0, mousePosCanvas.y);
  // ctx.lineTo(mousePosCanvas.x, mousePosCanvas.y)
  // ctx.stroke();

  // // Display mouse
  // const windingNumber = calculateWindingNumber(scaledContours, state.mousePos);
  // ctx.fillStyle = windingNumber === 0 ? PIXEL_OFF_COLOR : PIXEL_ON_COLOR;
  // ctx.beginPath();
  // ctx.arc(mousePosCanvas.x, mousePosCanvas.y, GRID_TO_CANVAS_PX, 0, 2 * Math.PI);
  // ctx.fill();
  // ctx.stroke();
}

async function main() {
  const response = await fetch('NotoSans-Regular.ttf');
  const arrayBuffer = await response.arrayBuffer();

  parsedFont = parseFont(arrayBuffer);

  const charInputElem = document.getElementById("char-input")! as HTMLInputElement;
  charInputElem.addEventListener('input', () => {
    const value = charInputElem.value;
    if (value.length === 1) {
      state.charCode = value.charCodeAt(0);
      redraw();
    }
  });
  const fontSizeInputElem = document.getElementById("font-size-input")! as HTMLInputElement;
  fontSizeInputElem.addEventListener('input', () => {
    const value = fontSizeInputElem.value;
    state.fontSize = parseInt(value);
    redraw();
  });

  const canvas = document.getElementById('canvas')! as HTMLCanvasElement;
  canvas.addEventListener('pointermove', (e) => {
    var rect = canvas.getBoundingClientRect();
    const v = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    state.mousePos = canvasToGrid(v);
    redraw();
  })

  redraw();
}

main();