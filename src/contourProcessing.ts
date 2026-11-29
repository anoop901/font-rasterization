import { lerpVector, type Vector } from "./geometry";
import type { GlyphPoint } from "./parseFont";
import { glyphPointToGrid } from "./transforms";

export type ContourSegment = ContourSegmentStraight | ContourSegmentCurved;

interface ContourSegmentStraight {
    type: "Straight";
    endpoint1: Vector;
    endpoint2: Vector;
}

interface ContourSegmentCurved {
    type: "Curved";
    endpoint1: Vector;
    controlPoint: Vector;
    endpoint2: Vector;
}

export function insertImplicitOnCurvePoints(contour: GlyphPoint[]): GlyphPoint[] {
    const result = [contour[0]];
    for (let i = 0; i < contour.length - 1; i++) {
        const pt1 = contour[i];
        const pt2 = contour[i + 1];
        if (!pt1.onCurve && !pt2.onCurve) {
            const midpoint = lerpVector(pt1.position, pt2.position, 0.5);
            result.push({
                position: midpoint,
                onCurve: true
            });
        }
        result.push(pt2);
    }
    return result;
}

export function contourToSegments(contour: GlyphPoint[]): ContourSegment[] {
    const contourSegments = [] as ContourSegment[];

    if (!contour[0].onCurve) {
        throw new Error("first point in contour was off-curve");
    }

    // copy the first point to the end
    contour = [...contour, contour[0]];

    // form contourSegments array by looking for on-on and on-off-on
    // patterns in the contour
    let i = 0;
    while (i < contour.length - 1) {
        if (contour[i + 1].onCurve) {
            contourSegments.push({
                type: "Straight",
                endpoint1: contour[i].position,
                endpoint2: contour[i + 1].position
            });
            i++;
        } else {
            contourSegments.push({
                type: "Curved",
                endpoint1: contour[i].position,
                controlPoint: contour[i + 1].position,
                endpoint2: contour[i + 2].position
            });
            i += 2;
        }
    }

    return contourSegments;
}

export function scaleContour(contour: GlyphPoint[], unitsPerEm: number, fontSize: number) {
    return contour.map(pt => ({
        ...pt,
        position: glyphPointToGrid(pt.position, unitsPerEm, fontSize),
    }));
}
