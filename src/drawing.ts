import { GRID_TO_CANVAS_PX, PIXEL_OFF_COLOR, PIXEL_ON_COLOR, PIXEL_SCALE, GLYPH_OUTLINE_COLOR, GLYPH_POINT_RADIUS, GLYPH_OUTLINE_WIDTH, ON_CURVE_POINT_COLOR, OFF_CURVE_POINT_COLOR } from "./constants";
import type { Vector } from "./geometry";
import type { AppState } from "./main";
import type { Font, Glyph, GlyphPoint } from "./parseFont";
import { calculateWindingNumber } from "./rasterization";
import { glyphPointToGrid, gridToCanvas } from "./transforms";

export function redraw(parsedFont: Font, state: AppState) {
    const canvas = document.getElementById('canvas')! as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!parsedFont) return;

    const { charCodeToGlyphIdx, glyphs } = parsedFont;

    const glyphIndex = charCodeToGlyphIdx(state.charCode);
    const glyph = glyphs[glyphIndex];

    const scaledContours: GlyphPoint[][] = glyph.contours.map(
        contour => contour.map(pt => ({
            position: glyphPointToGrid(pt.position, parsedFont.unitsPerEm, state.fontSize),
            onCurve: pt.onCurve
        }))
    );

    if (state.showPixels) {
        drawPixels(ctx, scaledContours);
    }
    if (state.showOutline) {
        drawOutline(ctx, glyph, parsedFont, state);
    }
    if (state.showRay) {
        drawRay(ctx, scaledContours, state);
    }
}

function drawPixels(ctx: CanvasRenderingContext2D, scaledContours: GlyphPoint[][]) {
    const PIXELS_PER_WIDTH = Math.ceil(ctx.canvas.width / GRID_TO_CANVAS_PX);
    const PIXELS_PER_HEIGHT = Math.ceil(ctx.canvas.height / GRID_TO_CANVAS_PX);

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
}

function drawOutline(ctx: CanvasRenderingContext2D, glyph: Glyph, parsedFont: Font, state: AppState) {


    ctx.strokeStyle = GLYPH_OUTLINE_COLOR;
    ctx.lineWidth = GLYPH_OUTLINE_WIDTH;

    for (const contour of glyph.contours) {
        for (let i = 0; i < contour.length; i++) {
            const pt1 = contour[i];
            const pt2 = contour[(i + 1) % contour.length];
            const pt1Canvas = gridToCanvas(glyphPointToGrid(pt1.position, parsedFont.unitsPerEm, state.fontSize));
            const pt2Canvas = gridToCanvas(glyphPointToGrid(pt2.position, parsedFont.unitsPerEm, state.fontSize));
            ctx.beginPath();
            ctx.moveTo(pt1Canvas.x, pt1Canvas.y);
            ctx.lineTo(pt2Canvas.x, pt2Canvas.y);
            ctx.stroke();
        }
    }

    for (const pt of glyph.points) {
        ctx.fillStyle = pt.onCurve ? ON_CURVE_POINT_COLOR : OFF_CURVE_POINT_COLOR
        const ptCanvas = gridToCanvas(glyphPointToGrid(pt.position, parsedFont.unitsPerEm, state.fontSize));
        ctx.fillRect(
            ptCanvas.x - GLYPH_POINT_RADIUS,
            ptCanvas.y - GLYPH_POINT_RADIUS,
            2 * GLYPH_POINT_RADIUS,
            2 * GLYPH_POINT_RADIUS
        );
    }
}

function drawRay(ctx: CanvasRenderingContext2D, scaledContours: GlyphPoint[][], state: AppState) {
    // Display ray from left of screen
    ctx.strokeStyle = PIXEL_ON_COLOR;
    ctx.lineWidth = 1;
    const mousePosCanvas = gridToCanvas(state.mousePos);
    ctx.beginPath();
    ctx.moveTo(0, mousePosCanvas.y);
    ctx.lineTo(mousePosCanvas.x, mousePosCanvas.y)
    ctx.stroke();

    // Display mouse
    const windingNumber = calculateWindingNumber(scaledContours, state.mousePos);
    ctx.fillStyle = windingNumber === 0 ? PIXEL_OFF_COLOR : PIXEL_ON_COLOR;
    ctx.beginPath();
    ctx.arc(mousePosCanvas.x, mousePosCanvas.y, GRID_TO_CANVAS_PX, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
}
