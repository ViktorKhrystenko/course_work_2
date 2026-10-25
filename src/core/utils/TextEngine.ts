import type {PageGeometry} from "../../types/geometry.ts";
import {mmToPx, ptToPx} from "./DimensionsCalculator.ts";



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

        // Обробка порожніх рядків (коли кілька разів натиснуто Enter)
        if (paragraph === '') {
            lines.push({ text: '', charsConsumed: isLastParagraph
                    ? 0
                    : 1 });
            continue;
        }

        const words = paragraph.split(' ');
        let currentLine = '';
        let consumedInLine = 0;

        for (let i = 0; i < words.length; i++) {
            const word = words[i];const isLastWord = i === words.length - 1;

            // Зберігаємо кількість символів слова + 1 для пробілу (якщо це не останнє слово)
            const charsInWordWithSpace = word.length + (isLastWord ? 0 : 1);

            // Перевіряємо, чи окреме слово ширше за доступну область
            if (context.measureText(word).width > maxWidth) {
                // Якщо рядок не порожній, зберігаємо його перед розривом довгого слова
                if (currentLine !== '') {
                    lines.push({ text: currentLine, charsConsumed: consumedInLine });
                    currentLine = '';
                    consumedInLine = 0;
                }

                // Посимвольне розбиття довгого слова (word-break)
                let tempLine = '';
                let tempConsumed = 0;
                for (let j = 0; j < word.length; j++) {
                    const char = word[j];
                    if (context.measureText(tempLine + char).width > maxWidth && tempLine !== '') {
                        lines.push({ text: tempLine, charsConsumed: tempConsumed });
                        tempLine = char;
                        tempConsumed = 1;
                    } else {
                        tempLine += char;
                        tempConsumed += 1;
                    }
                }
                // Залишок розірваного слова стає початком нового рядка
                currentLine = tempLine;
                // Додаємо пробіл до залишку, якщо це не останнє слово
                consumedInLine = tempConsumed + (isLastWord ? 0 : 1);
            }
            else {
                const testLine = currentLine === ''
                    ? word
                    : `${currentLine} ${word}`;

                const metrics = context.measureText(testLine);
                const testWidth = metrics.width;

                if (testWidth > maxWidth && i > 0) {
                    lines.push({ text: currentLine, charsConsumed: consumedInLine });
                    currentLine = word;
                    consumedInLine = charsInWordWithSpace;
                } else {
                    currentLine = testLine;
                    consumedInLine += charsInWordWithSpace;
                }
            }
        }

        // Для останнього рядка абзацу (якщо це не кінець всього тексту)
        // додаємо +1 до спожитих символів, щоб врахувати прихований символ '\n'
        if (!isLastParagraph) {
            consumedInLine += 1;
        }

        lines.push({ text: currentLine, charsConsumed: consumedInLine });
    }



    return lines;
}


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
        const substring = targetLine.text.substring(0, i);
        const metrics = context.measureText(substring);

        if (metrics.width > localX) {
            charOffsetInLine = Math.max(0, i - 1);
            break;
        }
        charOffsetInLine = i;
    }

    return charOffsetBeforeLine + charOffsetInLine;
}


export function getCursorCoordsFromIndex(lines: WrappedLine[], localIndex: number, fontSizePt: number, zoom: number, lineHeightMultiplier: number = 1.2): { x: number, y: number } | null {
    const fontSizePx = ptToPx(fontSizePt) * zoom;
    const lineHeightPx = fontSizePx * lineHeightMultiplier;

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${fontSizePx}px Arial`;

    let currentCharsCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineLength = line.charsConsumed;

        if (localIndex < currentCharsCount + lineLength || i === lines.length - 1) {
            const charOffsetInLine = Math.max(0, localIndex - currentCharsCount);
            const substring = line.text.substring(0, charOffsetInLine);
            const metrics = context.measureText(substring);

            return {
                x: metrics.width,
                y: i * lineHeightPx
            };
        }
        currentCharsCount += lineLength;
    }

    return null;
}


export function getVerticalNavigationIndex(pages: PagedTextResult[], globalCaretIndex: number, direction: 'up' | 'down', fontSizePt: number, zoom: number, targetX: number): number {
    // 1. Знаходимо сторінку, на якій зараз знаходиться курсор
    const pageIndex = pages.findIndex(p => {
        const pageTotalChars = p.lines.reduce((sum, l) => sum + l.charsConsumed, 0);
        return globalCaretIndex >= p.startIndex && globalCaretIndex <= p.startIndex + pageTotalChars;
    });

    if (pageIndex === -1) {
        return globalCaretIndex;
    }

    const currentPage = pages[pageIndex];
    const localIndex = globalCaretIndex - currentPage.startIndex;

    // 2. Визначаємо поточний рядок та його X-координату
    let currentLineIndex = 0;
    let currentCharsCount = 0;

    for (let i = 0; i < currentPage.lines.length; i++) {
        const lineLength = currentPage.lines[i].charsConsumed;
        if (localIndex < currentCharsCount + lineLength || i === currentPage.lines.length - 1) {
            currentLineIndex = i;
            break;
        }
        currentCharsCount += lineLength;
    }

    // 3. Знаходимо цільову сторінку та рядок (обробка переходів між сторінками)
    let targetPageIndex = pageIndex;
    const directionAdd = direction === 'up'
        ? -1
        : 1;
    let targetLineIndex = currentLineIndex + directionAdd;

    if (targetLineIndex < 0) {
        if (pageIndex === 0) {
            return 0;
        } // Досягнуто початку документа
        targetPageIndex = pageIndex - 1;
        targetLineIndex = pages[targetPageIndex].lines.length - 1;
    } else if (targetLineIndex >= currentPage.lines.length) {
        if (pageIndex === pages.length - 1) {
            // Досягнуто кінця документа
            const lastPage = pages[pageIndex];
            const lastPageTotal = lastPage.lines.reduce((sum, l) => sum + l.charsConsumed, 0);
            return lastPage.startIndex + lastPageTotal;
        }
        targetPageIndex = pageIndex + 1;
        targetLineIndex = 0;
    }

    const targetPage = pages[targetPageIndex];
    const targetLine = targetPage.lines[targetLineIndex];

    // 4. Рахуємо глобальний індекс початку цільового рядка
    let globalOffsetBeforeTargetLine = targetPage.startIndex;
    for (let i = 0; i < targetLineIndex; i++) {
        globalOffsetBeforeTargetLine += targetPage.lines[i].charsConsumed;
    }

    // 5. Знаходимо індекс символу в цільовому рядку, що найбільше відповідає X-координаті
    const fontSizePx = ptToPx(fontSizePt) * zoom;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${fontSizePx}px Arial`;

    let charOffsetInLine = 0;
    for (let i = 0; i <= targetLine.text.length; i++) {
        const substring = targetLine.text.substring(0, i);
        const metrics = context.measureText(substring);

        if (metrics.width > targetX) {
            charOffsetInLine = Math.max(0, i - 1);
            break;
        }
        charOffsetInLine = i;
    }

    // Не дозволяємо курсору стати на невидимий пробіл після кінця слова
    const safeCharOffset = Math.min(charOffsetInLine, targetLine.text.length);

    return globalOffsetBeforeTargetLine + safeCharOffset;
}