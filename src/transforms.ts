import { GRID_TO_CANVAS_PX } from "./constants"
import type { Vector } from "./geometry"

export function glyphPointToGrid(pt: Vector, unitsPerEm: number, fontSize: number): Vector {
    return {
        x: 10 + pt.x / unitsPerEm * fontSize,
        y: 30 - pt.y / unitsPerEm * fontSize,
    }
}

export function gridToCanvas(pt: Vector): Vector {
    return {
        x: pt.x * GRID_TO_CANVAS_PX,
        y: pt.y * GRID_TO_CANVAS_PX,
    }
}

export function canvasToGrid(pt: Vector): Vector {
    return {
        x: pt.x / GRID_TO_CANVAS_PX,
        y: pt.y / GRID_TO_CANVAS_PX,
    }
}