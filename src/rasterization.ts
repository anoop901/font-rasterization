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

export function calculateWindingNumber(contours: Vector[][], testPoint: Vector): number {
    const pairs = [];
    for (const contour of contours) {
        for (let i = 0; i < contour.length; i++) {
            const pt1 = contour[i];
            const pt2 = contour[(i + 1) % contour.length];
            pairs.push({ pt1, pt2 });
        }
    }

    let windingNumber = 0;
    for (const pair of pairs) {
        windingNumber += rayIntersectionTest(pair.pt1, pair.pt2, testPoint);
    }

    return windingNumber;
}