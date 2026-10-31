import type { PagedTextResult } from "./TextEngine/types.ts";

export interface SpreadData {
    id: string;
    leftPage?: PagedTextResult;
    rightPage?: PagedTextResult;
}

export function groupPagesIntoSpreads(pages: PagedTextResult[]): SpreadData[] {
    const spreads: SpreadData[] = [];
    let currentSpread: SpreadData = { id: crypto.randomUUID() };

    for (const page of pages) {
        if (page.geometry.isRightPage) {
            currentSpread.rightPage = page;
            spreads.push(currentSpread);

            currentSpread = { id: crypto.randomUUID() };
        } else {
            currentSpread.leftPage = page;
        }
    }

    if (currentSpread.leftPage && !currentSpread.rightPage) {
        spreads.push(currentSpread);
    }

    return spreads;
}