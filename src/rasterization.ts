import { inverse_lerp, lerp, lerpVector, type Vector } from "./geometry";
import type { Glyph, GlyphPoint } from "./parseFont";

function rayIntersectionTest(pt1: Vector, pt2: Vector, testPoint: Vector): number {

    let resultIfIntersection: number;
    if (pt1.y < pt2.y) {
        if (testPoint.y < pt1.y || pt2.y <= testPoint.y) {
            return 0;
        }
        resultIfIntersection = 1;
    } else {
        if (testPoint.y < pt2.y || pt1.y <= testPoint.y) {
            return 0;
        }
        resultIfIntersection = -1;
    }

    const weight = inverse_lerp(pt1.y, pt2.y, testPoint.y);
    const intersectionX = lerp(pt1.x, pt2.x, weight);

    return testPoint.x > intersectionX ? resultIfIntersection : 0;
}

type ContourSegment = ContourSegmentStraight | ContourSegmentCurved;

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

function insertImplicitOnCurvePoints(contour: GlyphPoint[]): GlyphPoint[] {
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

function contourToSegments(contour: GlyphPoint[]): ContourSegment[] {
    const contourSegments = [] as ContourSegment[];

    if (!contour[0].onCurve) {
        throw new Error("first point in contour was off-curve");
    }

    // copy the first point to the end
    contour = [...contour, contour[0]];

    contour = insertImplicitOnCurvePoints(contour);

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

export function calculateWindingNumber(contours: GlyphPoint[][], testPoint: Vector): number {
    let contourSegments = [] as ContourSegment[];
    for (const contour of contours) {
        contourSegments = contourSegments.concat(contourToSegments(contour))
    }

    let windingNumber = 0;
    for (const contourSegment of contourSegments) {
        windingNumber += rayIntersectionTest(contourSegment.endpoint1, contourSegment.endpoint2, testPoint);
    }

    return windingNumber;
}