import { mmToPx, ptToPx } from "../DimensionsCalculator.ts";
import type { PageGeometry } from "../../../types/geometry.ts";
import type { PaginationConfig, PagedTextResult, WrappedLine } from "./types.ts";

/**
 * Розбиває текст на рядки, вимірюючи ширину символів через Canvas API.
 * Враховує розриви рядків (\n) та примусово переносить слова, що перевищують maxWidth.
 */
export function wrapText(text: string, maxWidth: number, fontSize: number, fontFamily: string = 'Arial'): WrappedLine[] {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (!context) {
        return [{ text, charsConsumed: text.length }];
    }

    context.font = `${fontSize}pt ${fontFamily}`;

    const lines: WrappedLine[] = [];
    const paragraphs = text.split('\n');

    for (let p = 0; p < paragraphs.length; p++) {
        const paragraph = paragraphs[p];
        const isLastParagraph = p === paragraphs.length - 1;

        if (paragraph === '') {
            lines.push({ text: '', charsConsumed: isLastParagraph ? 0 : 1 });
            continue;
        }

        let currentLine = '';

        for (let i = 0; i < paragraph.length; i++) {
            const char = paragraph[i];
            const testWidth = context.measureText(currentLine + char).width;

            if (testWidth > maxWidth && currentLine.length > 0) {
                if (char === ' ') {
                    lines.push({ text: currentLine, charsConsumed: currentLine.length + 1 });
                    currentLine = '';
                } else {
                    lines.push({ text: currentLine, charsConsumed: currentLine.length });
                    currentLine = char;
                }
            } else {
                currentLine += char;
            }
        }

        const consumedEnd = currentLine.length + (isLastParagraph ? 0 : 1);
        lines.push({ text: currentLine, charsConsumed: consumedEnd });
    }

    return lines;
}

/**
 * Розподіляє згенеровані рядки по сторінках (пагінація) на основі висоти робочої області.
 */
export function paginateText(rawText: string, config: PaginationConfig): PagedTextResult[] {
    const { baseGeometry, fontSizePt, lineHeightMultiplier } = config;

    const safeWidthMm = baseGeometry.trimWidth - baseGeometry.margins.inner - baseGeometry.margins.outer;
    const safeHeightMm = baseGeometry.trimHeight - baseGeometry.margins.top - baseGeometry.margins.bottom;

    const safeWidthPx = mmToPx(safeWidthMm, 1);
    const safeHeightPx = mmToPx(safeHeightMm, 1);

    const allLines = wrapText(rawText, safeWidthPx, fontSizePt);
    const lineHeightPx = ptToPx(fontSizePt) * lineHeightMultiplier;

    const pages: PagedTextResult[] = [];
    let currentLines: WrappedLine[] = [];
    let currentY = 0;

    let pageIndex = 0;
    let currentCharIndex = 0;
    let nextPageCharIndex = 0;

    for (const line of allLines) {
        if (currentY + lineHeightPx > safeHeightPx) {
            pages.push(createPageRecord(currentLines, baseGeometry, pageIndex, currentCharIndex));
            currentCharIndex = nextPageCharIndex;

            currentLines = [];
            currentY = 0;
            pageIndex++;
        }
        nextPageCharIndex += line.charsConsumed;

        currentLines.push(line);
        currentY += lineHeightPx;
    }

    if (currentLines.length > 0) {
        pages.push(createPageRecord(currentLines, baseGeometry, pageIndex, currentCharIndex));
    }

    return pages;
}

function createPageRecord(lines: WrappedLine[], template: Omit<PageGeometry, 'id' | 'isRightPage'>, index: number, charIndex: number): PagedTextResult {
    const UUID = crypto.randomUUID();

    return {
        pageId: UUID,
        geometry: {
            ...template,
            id: UUID,
            isRightPage: index % 2 === 0
        },
        lines: [...lines],
        startIndex: charIndex
    };
}