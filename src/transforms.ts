import { GRID_TO_CANVAS_PX } from "./constants"

export function glyphPointToGrid(pt: { x: number, y: number }, unitsPerEm: number, fontSize: number): { x: number, y: number } {
    return {
        x: 10 + pt.x / unitsPerEm * fontSize,
        y: 30 - pt.y / unitsPerEm * fontSize,
    }
}

export function gridToCanvas(pt: { x: number, y: number }): { x: number, y: number } {
    return {
        x: pt.x * GRID_TO_CANVAS_PX,
        y: pt.y * GRID_TO_CANVAS_PX,
    }
}

export function canvasToGrid(pt: { x: number, y: number }): { x: number, y: number } {
    return {
        x: pt.x / GRID_TO_CANVAS_PX,
        y: pt.y / GRID_TO_CANVAS_PX,
    }
}