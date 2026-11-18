export interface Vector {
    x: number;
    y: number;
}

export function lerp(a: number, b: number, weight: number): number {
    return a + (b - a) * weight;
}

export function lerpVector(a: Vector, b: Vector, weight: number): Vector {
    return {
        x: lerp(a.x, b.x, weight),
        y: lerp(a.y, b.y, weight)
    }
}

export function inverse_lerp(a: number, b: number, x: number): number {
    return (x - a) / (b - a);
}
