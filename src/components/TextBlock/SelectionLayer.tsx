import { useMemo } from "react";
import { Rect } from "react-konva";
import type { WrappedLine } from "../../core/utils/TextEngine/types.ts";

interface SelectionLayerProps {
    lines: WrappedLine[];
    startIndex: number;
    selectionStart: number | null;
    selectionEnd: number | null;
    scaledFontSizePx: number;
    scaledLineHeightPx: number;
}

export const SelectionLayer = ({
                                   lines,
                                   startIndex,
                                   selectionStart,
                                   selectionEnd,
                                   scaledFontSizePx,
                                   scaledLineHeightPx
                               }: SelectionLayerProps) => {
    // Розрахунок прямокутників виділення на основі глобальних індексів
    const selectionRects = useMemo(() => {
        if (selectionStart === null || selectionEnd === null || selectionStart === selectionEnd) {
            return [];
        }

        const minIndex = Math.min(selectionStart, selectionEnd);
        const maxIndex = Math.max(selectionStart, selectionEnd);
        const totalCharsInPage = lines.reduce((sum, line) => sum + line.charsConsumed, 0);
        const pageEndIndex = startIndex + totalCharsInPage;

        // Перевірка чи потрапляє виділення на поточну сторінку
        if (maxIndex <= startIndex || minIndex >= pageEndIndex) {
            return [];
        }

        const localStart = Math.max(0, minIndex - startIndex);
        const localEnd = Math.min(totalCharsInPage, maxIndex - startIndex);

        const rects = [];
        let currentCharsCount = 0;

        // Створюємо позаекранний контекст для точного вимірювання ширини тексту з урахуванням зуму
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;
        context.font = `${scaledFontSizePx}px Arial`;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const lineLength = line.charsConsumed;
            const lineStart = currentCharsCount;
            const lineEnd = currentCharsCount + lineLength;

            if (localStart < lineEnd && localEnd > lineStart) {
                const highlightStartInLine = Math.min(line.text.length, Math.max(0, localStart - lineStart));
                const highlightEndInLine = Math.min(line.text.length, localEnd - lineStart);

                let startX = 0;
                let width = 0;

                if (highlightStartInLine < highlightEndInLine) {
                    const textBefore = line.text.substring(0, highlightStartInLine);
                    const textHighlighted = line.text.substring(highlightStartInLine, highlightEndInLine);
                    startX = context.measureText(textBefore).width;
                    width = context.measureText(textHighlighted).width;
                } else {
                    startX = context.measureText(line.text).width;
                    width = context.measureText(" ").width;
                }

                // Додаємо ширину пробілу, якщо виділення переноситься на наступний рядок
                if (localEnd >= lineEnd && width > 0) {
                    width += context.measureText(" ").width;
                }

                rects.push({
                    x: startX,
                    y: i * scaledLineHeightPx,
                    width: width,
                    height: scaledLineHeightPx
                });
            }
            currentCharsCount += lineLength;
        }
        return rects;
    }, [selectionStart, selectionEnd, startIndex, lines, scaledFontSizePx, scaledLineHeightPx]);

    return (
        <>
            {selectionRects.map((rect, i) => (
                <Rect
                    key={`sel-${i}`}
                    x={rect.x}
                    y={rect.y}
                    width={rect.width}
                    height={rect.height}
                    fill="rgba(0, 120, 215, 0.4)"
                />
            ))}
        </>
    );
};