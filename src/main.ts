import { parseFont } from "./parseFont";
import "./style.css";

const CANVAS_SCALE = 0.3;

function pointToCanvas(pt: { x: number, y: number }): { x: number, y: number } {
  return {
    x: 100 + pt.x * CANVAS_SCALE,
    y: 300 - pt.y * CANVAS_SCALE
  }
}

async function main() {
  const response = await fetch('NotoSans-Regular.ttf');
  const arrayBuffer = await response.arrayBuffer();

  const { glyphs, charCodeToGlyphIdx } = parseFont(arrayBuffer);

  const canvas = document.querySelector<HTMLCanvasElement>('#app canvas')!;
  const ctx = canvas.getContext('2d')!;

  const glyphIndex = charCodeToGlyphIdx(65);
  const glyph = glyphs[glyphIndex];

  ctx.fillStyle = 'black';
  for (const pt of glyph.points) {
    const ptCanvas = pointToCanvas(pt);
    ctx.fillRect(ptCanvas.x - 2, ptCanvas.y - 2, 4, 4);
  }

  ctx.strokeStyle = 'black';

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

main();