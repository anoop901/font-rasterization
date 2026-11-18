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

interface ContourSegment {
    endpoint1: Vector;
    endpoint2: Vector;
}

function contourToSegments(contour: Vector[]): ContourSegment[] {
    const contourSegments = [] as ContourSegment[];
    for (let i = 0; i < contour.length; i++) {
        const endpoint1 = contour[i];
        const endpoint2 = contour[(i + 1) % contour.length];
        contourSegments.push({ endpoint1, endpoint2 });
    }
    return contourSegments
}

export function calculateWindingNumber(contours: Vector[][], testPoint: Vector): number {
    let contourSegments = [] as ContourSegment[];
    for (const contour of contours) {
        contourSegments = contourSegments.concat(contourToSegments(contour))
    }

    let windingNumber = 0;
    for (const ContourSegment of contourSegments) {
        windingNumber += rayIntersectionTest(ContourSegment.endpoint1, ContourSegment.endpoint2, testPoint);
    }

    return windingNumber;
}