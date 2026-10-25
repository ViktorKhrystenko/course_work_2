import type { PageGeometry } from "../../../types/geometry.ts";

export interface PaginationConfig {
    baseGeometry: Omit<PageGeometry, 'id' | 'isRightPage'>;
    fontSizePt: number;
    lineHeightMultiplier: number;
}

export interface PagedTextResult {
    pageId: string;
    geometry: PageGeometry;
    lines: WrappedLine[];
    startIndex: number;
}

export interface WrappedLine {
    text: string;
    charsConsumed: number;
}