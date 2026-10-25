import { ptToPx } from "../DimensionsCalculator.ts";
import type { WrappedLine, PagedTextResult } from "./types.ts";

/**
 * Розраховує відносний індекс символу в тексті на основі локальних координат кліку.
 */
export function getCharIndexFromClick(lines: WrappedLine[], localX: number, localY: number, fontSizePt: number, lineHeightMultiplier: number = 1.2): number {
    const fontSizePx = ptToPx(fontSizePt);
    const lineHeightPx = fontSizePx * lineHeightMultiplier;

    let lineIndex = Math.floor(localY / lineHeightPx);
    if (lineIndex < 0) {
        lineIndex = 0;
    }
    if (lineIndex >= lines.length) {
        lineIndex = lines.length - 1;
    }

    const targetLine = lines[lineIndex];
    let charOffsetBeforeLine = 0;

    for (let i = 0; i < lineIndex; i++) {
        charOffsetBeforeLine += lines[i].charsConsumed;
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${fontSizePx}px Arial`;

    let charOffsetInLine = 0;
    for (let i = 0; i <= targetLine.text.length; i++) {
        const metrics = context.measureText(targetLine.text.substring(0, i));

        if (metrics.width > localX) {
            charOffsetInLine = Math.max(0, i - 1);
            break;
        }
        charOffsetInLine = i;
    }

    return charOffsetBeforeLine + charOffsetInLine;
}

/**
 * Отримує координати (x, y) для відмальовування курсора на основі його індексу в тексті.
 */
export function getCursorCoordsFromIndex(lines: WrappedLine[], localIndex: number, fontSizePt: number, zoom: number, lineHeightMultiplier: number = 1.2): { x: number, y: number } | null {
    const fontSizePx = ptToPx(fontSizePt) * zoom;
    const lineHeightPx = fontSizePx * lineHeightMultiplier;

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${fontSizePx}px Arial`;

    let currentCharsCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (localIndex < currentCharsCount + line.charsConsumed || i === lines.length - 1) {
            const charOffsetInLine = Math.max(0, localIndex - currentCharsCount);
            const substring = line.text.substring(0, charOffsetInLine);

            return {
                x: context.measureText(substring).width,
                y: i * lineHeightPx
            };
        }
        currentCharsCount += line.charsConsumed;
    }

    return null;
}

/**
 * Обчислює новий індекс каретки при вертикальній навігації (стрілки вгору/вниз),
 * зберігаючи початкову ідеальну X-координату.
 */
export function getVerticalNavigationIndex(pages: PagedTextResult[], globalCaretIndex: number, direction: 'up' | 'down', fontSizePt: number, zoom: number, targetX: number): number {
    const pageIndex = pages.findIndex(p => {
        const pageTotalChars = p.lines.reduce((sum, l) => sum + l.charsConsumed, 0);
        return globalCaretIndex >= p.startIndex && globalCaretIndex <= p.startIndex + pageTotalChars;
    });

    if (pageIndex === -1) {
        return globalCaretIndex;
    }

    const currentPage = pages[pageIndex];
    const localIndex = globalCaretIndex - currentPage.startIndex;

    let currentLineIndex = 0;
    let currentCharsCount = 0;

    for (let i = 0; i < currentPage.lines.length; i++) {
        if (localIndex < currentCharsCount + currentPage.lines[i].charsConsumed || i === currentPage.lines.length - 1) {
            currentLineIndex = i;
            break;
        }
        currentCharsCount += currentPage.lines[i].charsConsumed;
    }

    let targetPageIndex = pageIndex;
    let targetLineIndex = currentLineIndex + (direction === 'up' ? -1 : 1);

    if (targetLineIndex < 0) {
        if (pageIndex === 0) {
            return 0;
        }
        targetPageIndex = pageIndex - 1;
        targetLineIndex = pages[targetPageIndex].lines.length - 1;
    } else if (targetLineIndex >= currentPage.lines.length) {
        if (pageIndex === pages.length - 1) {
            const lastPage = pages[pageIndex];
            return lastPage.startIndex + lastPage.lines.reduce((sum, l) => sum + l.charsConsumed, 0);
        }
        targetPageIndex = pageIndex + 1;
        targetLineIndex = 0;
    }

    const targetPage = pages[targetPageIndex];
    const targetLine = targetPage.lines[targetLineIndex];
    let globalOffsetBeforeTargetLine = targetPage.startIndex;

    for (let i = 0; i < targetLineIndex; i++) {
        globalOffsetBeforeTargetLine += targetPage.lines[i].charsConsumed;
    }

    const fontSizePx = ptToPx(fontSizePt) * zoom;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${fontSizePx}px Arial`;

    let charOffsetInLine = 0;
    for (let i = 0; i <= targetLine.text.length; i++) {
        if (context.measureText(targetLine.text.substring(0, i)).width > targetX) {
            charOffsetInLine = Math.max(0, i - 1);
            break;
        }
        charOffsetInLine = i;
    }

    return globalOffsetBeforeTargetLine + Math.min(charOffsetInLine, targetLine.text.length);
}