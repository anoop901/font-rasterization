import { type ContourSegment } from "./contourProcessing";
import { inverse_lerp, lerp, type Vector } from "./geometry";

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

export function calculateWindingNumber(segments: ContourSegment[], testPoint: Vector): number {
    let windingNumber = 0;
    for (const contourSegment of segments) {
        windingNumber += rayIntersectionTest(contourSegment.endpoint1, contourSegment.endpoint2, testPoint);
    }

    return windingNumber;
}