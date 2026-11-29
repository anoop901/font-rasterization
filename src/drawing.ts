import { GRID_TO_CANVAS_PX, PIXEL_OFF_COLOR, PIXEL_ON_COLOR, PIXEL_SCALE, GLYPH_OUTLINE_COLOR, GLYPH_POINT_RADIUS, GLYPH_OUTLINE_WIDTH, ON_CURVE_POINT_COLOR, OFF_CURVE_POINT_COLOR } from "./constants";
import { contourToSegments, insertImplicitOnCurvePoints, scaleContour, type ContourSegment } from "./contourProcessing";
import type { Vector } from "./geometry";
import type { AppState } from "./main";
import type { Font } from "./parseFont";
import { calculateWindingNumber } from "./rasterization";
import { gridToCanvas } from "./transforms";

export function redraw(parsedFont: Font, state: AppState) {
    const canvas = document.getElementById('canvas')! as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!parsedFont) return;

    const { charCodeToGlyphIdx, glyphs } = parsedFont;

    const glyphIndex = charCodeToGlyphIdx(state.charCode);
    const glyph = glyphs[glyphIndex];

    const segments = []

    for (let contour of glyph.contours) {
        contour = scaleContour(contour, parsedFont.unitsPerEm, state.fontSize);
        contour = insertImplicitOnCurvePoints(contour);
        segments.push(...contourToSegments(contour));
    }
    // TODO: subdivide curved segments into straight segments

    if (state.showPixels) {
        drawPixels(ctx, segments);
    }
    if (state.showOutline) {
        drawOutline(ctx, segments);
    }
    if (state.showRay) {
        drawRay(ctx, segments, state.mousePos);
    }
}

function drawPixels(ctx: CanvasRenderingContext2D, segments: ContourSegment[]) {
    const PIXELS_PER_WIDTH = Math.ceil(ctx.canvas.width / GRID_TO_CANVAS_PX);
    const PIXELS_PER_HEIGHT = Math.ceil(ctx.canvas.height / GRID_TO_CANVAS_PX);

    // Draw rendered pixel grid
    for (let x = 0; x < PIXELS_PER_WIDTH; x++) {
        for (let y = 0; y < PIXELS_PER_HEIGHT; y++) {
            const gridCenter = { x: x + 0.5, y: y + 0.5 };
            const gridCenterCanvas = gridToCanvas(gridCenter);
            const windingNumber = calculateWindingNumber(segments, gridCenter);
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

function drawContourPoint(ctx: CanvasRenderingContext2D, pt: Vector, onCurve: boolean) {
    ctx.fillStyle = onCurve ? ON_CURVE_POINT_COLOR : OFF_CURVE_POINT_COLOR
    const ptCanvas = gridToCanvas(pt);
    ctx.fillRect(
        ptCanvas.x - GLYPH_POINT_RADIUS,
        ptCanvas.y - GLYPH_POINT_RADIUS,
        2 * GLYPH_POINT_RADIUS,
        2 * GLYPH_POINT_RADIUS
    );
}

function drawOutline(ctx: CanvasRenderingContext2D, segments: ContourSegment[]) {
    ctx.strokeStyle = GLYPH_OUTLINE_COLOR;
    ctx.lineWidth = GLYPH_OUTLINE_WIDTH;

    for (const segment of segments) {
        const endpoint1Canvas = gridToCanvas(segment.endpoint1);
        const endpoint2Canvas = gridToCanvas(segment.endpoint2);

        if (segment.type === "Curved") {
            const controlPointCanvas = gridToCanvas(segment.controlPoint);
            ctx.moveTo(endpoint1Canvas.x, endpoint1Canvas.y);
            ctx.quadraticCurveTo(controlPointCanvas.x, controlPointCanvas.y, endpoint2Canvas.x, endpoint2Canvas.y);
        } else {
            ctx.moveTo(endpoint1Canvas.x, endpoint1Canvas.y);
            ctx.lineTo(endpoint2Canvas.x, endpoint2Canvas.y);
        }
        ctx.stroke();
    }


    for (const segment of segments) {
        drawContourPoint(ctx, segment.endpoint1, true);
        if (segment.type === "Curved") {
            drawContourPoint(ctx, segment.controlPoint, false);
        }
        drawContourPoint(ctx, segment.endpoint2, true);
    }
}

function drawRay(ctx: CanvasRenderingContext2D, segments: ContourSegment[], mousePos: Vector) {
    // Display ray from left of screen
    ctx.strokeStyle = PIXEL_ON_COLOR;
    ctx.lineWidth = 1;
    const mousePosCanvas = gridToCanvas(mousePos);
    ctx.beginPath();
    ctx.moveTo(0, mousePosCanvas.y);
    ctx.lineTo(mousePosCanvas.x, mousePosCanvas.y)
    ctx.stroke();

    // Display mouse
    const windingNumber = calculateWindingNumber(segments, mousePos);
    ctx.fillStyle = windingNumber === 0 ? PIXEL_OFF_COLOR : PIXEL_ON_COLOR;
    ctx.beginPath();
    ctx.arc(mousePosCanvas.x, mousePosCanvas.y, GRID_TO_CANVAS_PX, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
}
