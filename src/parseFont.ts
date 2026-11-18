import type { Vector } from "./geometry";

export type Font = ReturnType<typeof parseFont>;
export type Glyph = ReturnType<typeof parseFont>["glyphs"][0];

interface TableDirectoryEntry {
    tag: string;
    offset: number;
    length: number;
}

interface Segment {
    startCode: number;
    endCode: number;
    idDelta: number;
    idRangeOffset: number;
}

export interface GlyphPoint {
    position: Vector;
    onCurve: boolean;
}

export function parseFont(arrayBuffer: ArrayBuffer) {
    const view = new DataView(arrayBuffer);
    const numTables = view.getUint16(4);

    const TABLE_DIRECTORY_ENTRIES_START = 12;
    const TABLE_DIRECTORY_ENTRY_LENGTH = 16;

    const tableDirectory = new Map<string, TableDirectoryEntry>();

    for (let i = 0; i < numTables; i++) {
        const entryOffset = TABLE_DIRECTORY_ENTRIES_START + TABLE_DIRECTORY_ENTRY_LENGTH * i;
        const tag = String.fromCharCode(
            view.getUint8(entryOffset),
            view.getUint8(entryOffset + 1),
            view.getUint8(entryOffset + 2),
            view.getUint8(entryOffset + 3)
        );
        const offset = view.getUint32(entryOffset + 8);
        const length = view.getUint32(entryOffset + 12);
        tableDirectory.set(tag, { tag, offset, length })
    }

    function getTableDirEntry(tag: string) {
        const tableDirEntry = tableDirectory.get(tag);
        if (!tableDirEntry) {
            throw new Error(`no ${tag} table in font file`);
        }
        return tableDirEntry;
    }

    const headTableDirEntry = getTableDirEntry('head');

    const indexToLocFormat = view.getInt16(headTableDirEntry.offset + 50);
    if (indexToLocFormat !== 1) {
        throw new Error("only long format loca supported");
    }

    const unitsPerEm = view.getUint16(headTableDirEntry.offset + 18);

    const locaTableDirEntry = getTableDirEntry('loca');

    const maxpTableDirEntry = getTableDirEntry('maxp');
    const numGlyphs = view.getUint16(maxpTableDirEntry.offset + 4);

    const glyfTableDirEntry = getTableDirEntry('glyf');

    function parseGlyph(offset: number) {
        const numContours = view.getInt16(offset);
        const xMin = view.getInt16(offset + 2);
        const yMin = view.getInt16(offset + 4);
        const xMax = view.getInt16(offset + 6);
        const yMax = view.getInt16(offset + 8);

        offset += 10;
        const endPtsOfContours = [];
        for (let contourIdx = 0; contourIdx < numContours; contourIdx++) {
            const endPt = view.getInt16(offset + 2 * contourIdx);
            endPtsOfContours.push(endPt);
        }

        const numPoints = endPtsOfContours[endPtsOfContours.length - 1] + 1;

        offset += 2 * numContours;

        const instructionLength = view.getUint16(offset);

        offset += 2 + instructionLength;

        const allPointsFlags = [];
        for (let pointIdx = 0; pointIdx < numPoints; pointIdx++) {
            const flagsByte = view.getUint8(offset);
            offset++;
            const flags = {
                onCurve: (flagsByte & (1 << 0)) !== 0,
                xShortVector: (flagsByte & (1 << 1)) !== 0,
                yShortVector: (flagsByte & (1 << 2)) !== 0,
                repeat: (flagsByte & (1 << 3)) !== 0,
                thisXIsSame: (flagsByte & (1 << 4)) !== 0,
                thisYIsSame: (flagsByte & (1 << 5)) !== 0,
            }
            allPointsFlags.push(flags);
            if (flags.repeat) {
                const repeatCount = view.getUint8(offset);
                offset++;
                for (let repeatIdx = 0; repeatIdx < repeatCount; repeatIdx++) {
                    allPointsFlags.push(flags);
                }
                pointIdx += repeatCount;
            }
        }

        const xCoordinates: number[] = [];
        for (let pointIdx = 0; pointIdx < numPoints; pointIdx++) {
            const prevXCoordinate = (xCoordinates.length !== 0)
                ? xCoordinates[xCoordinates.length - 1]
                : 0;
            const flags = allPointsFlags[pointIdx];
            let deltaX = 0;
            if (flags.xShortVector) {
                const sign = flags.thisXIsSame ? 1 : -1;
                const value = view.getUint8(offset);
                offset++;
                deltaX = sign * value;
            } else {
                if (flags.thisXIsSame) {
                    deltaX = 0;
                } else {
                    const value = view.getInt16(offset);
                    offset += 2;
                    deltaX = value;
                }
            }
            xCoordinates.push(prevXCoordinate + deltaX);
        }
        const yCoordinates: number[] = [];
        for (let pointIdx = 0; pointIdx < numPoints; pointIdx++) {
            const prevYCoordinate = (yCoordinates.length !== 0)
                ? yCoordinates[yCoordinates.length - 1]
                : 0;
            const flags = allPointsFlags[pointIdx];
            let deltaY = 0;
            if (flags.yShortVector) {
                const sign = flags.thisYIsSame ? 1 : -1;
                const value = view.getUint8(offset);
                offset++;
                deltaY = sign * value;
            } else {
                if (flags.thisYIsSame) {
                    deltaY = 0;
                } else {
                    const value = view.getInt16(offset);
                    offset += 2;
                    deltaY = value;
                }
            }
            yCoordinates.push(prevYCoordinate + deltaY);
        }

        /**
         * xShortVector=1 thisXIsSame=0: uint8, negative
         * xShortVector=1 thisXIsSame=1: uint8, positive
         * xShortVector=0 thisXIsSame=0: int16
         * xShortVector=0 thisXIsSame=1: (nothing)
         */

        const points = [] as GlyphPoint[];
        for (let pointIdx = 0; pointIdx < numPoints; pointIdx++) {
            points.push({
                position: {
                    x: xCoordinates[pointIdx],
                    y: yCoordinates[pointIdx]
                },
                onCurve: allPointsFlags[pointIdx].onCurve
            });
        }

        const contours = [] as GlyphPoint[][];
        let startOfContour = 0;
        for (let contourIdx = 0; contourIdx < numContours; contourIdx++) {
            const endOfContour = endPtsOfContours[contourIdx];
            contours.push(points.slice(startOfContour, endOfContour + 1))
            startOfContour = endOfContour + 1;
        }

        return { endPtsOfContours, points, contours };
    }

    const glyphs = [];
    for (let glyphIdx = 0; glyphIdx < numGlyphs; glyphIdx++) {
        const loc = view.getUint32(locaTableDirEntry.offset + 4 * glyphIdx);
        let offset = glyfTableDirEntry.offset + loc;
        glyphs.push(parseGlyph(offset));
    }

    const cmapTableDirEntry = getTableDirEntry('cmap');

    const version = view.getUint16(cmapTableDirEntry.offset);
    const numSubtables = view.getUint16(cmapTableDirEntry.offset + 2);

    function getSubtableOffset() {
        let offset = cmapTableDirEntry.offset + 4;
        for (let subtableIdx = 0; subtableIdx < numSubtables; subtableIdx++) {
            const platformID = view.getUint16(offset);
            const platformSpecificID = view.getUint16(offset + 2);
            const subtableOffset = view.getUint32(offset + 4);
            if (platformID === 0 && platformSpecificID === 3) {
                return subtableOffset;
            }
            offset += 8;
        }
        throw new Error("no subtable found for Unicode (BMP)")
    }

    function parseSubtable(subtableOffset: number): Segment[] {
        const format = view.getUint16(subtableOffset);

        if (format !== 4) {
            throw new Error("cmap subtable format other than 4 not supported");
        }

        const segCount = view.getUint16(subtableOffset + 6) / 2;

        const endCode: number[] = [];
        let offset = subtableOffset + 14;
        for (let segIndex = 0; segIndex < segCount; segIndex++) {
            endCode.push(view.getUint16(offset))
            offset += 2;
        }

        offset += 2; // reservedPad

        const startCode: number[] = [];
        for (let segIndex = 0; segIndex < segCount; segIndex++) {
            startCode.push(view.getUint16(offset))
            offset += 2;
        }

        const idDelta: number[] = [];
        for (let segIndex = 0; segIndex < segCount; segIndex++) {
            idDelta.push(view.getUint16(offset))
            offset += 2;
        }

        const idRangeOffset: number[] = [];
        for (let segIndex = 0; segIndex < segCount; segIndex++) {
            idRangeOffset.push(view.getUint16(offset))
            offset += 2;
        }

        const segments: Segment[] = [];
        for (let segIndex = 0; segIndex < segCount; segIndex++) {
            segments.push({
                startCode: startCode[segIndex],
                endCode: endCode[segIndex],
                idDelta: idDelta[segIndex],
                idRangeOffset: idRangeOffset[segIndex]
            })
        }

        return segments;
    }

    const subtableOffset = cmapTableDirEntry.offset + getSubtableOffset();
    const segments = parseSubtable(subtableOffset);

    function charCodeToGlyphIdx(charCode: number): number {
        const segment = segments.find((s) => s.startCode <= charCode && charCode <= s.endCode);
        if (!segment) return 0;
        if (segment.idRangeOffset !== 0) {
            throw new Error("segment with idRangeOffset != 0 not supported")
        }
        return (charCode + segment.idDelta) % 65536;
    }

    return { glyphs, charCodeToGlyphIdx, unitsPerEm };
}