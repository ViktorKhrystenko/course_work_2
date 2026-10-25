import {Group, Line, Rect, Text} from 'react-konva';
import {mmToPx, ptToPx} from "../core/utils/DimensionsCalculator.ts";
import {useEffect, useMemo, useState} from "react";
import {getCursorCoordsFromIndex, type WrappedLine} from "../core/utils/TextEngine.ts";

interface TextBlockProps {
    name?: string;
    id?: string;
    text: string;
    lines: WrappedLine[]; // Передаємо масив рядків із рушія
    startIndex: number; // Глобальний індекс початку цієї сторінки
    selectionStart: number | null; // Глобальний індекс початку виділення
    selectionEnd: number | null;   // Глобальний індекс кінця виділення
    x: number;
    y: number;
    fontSize: number;
    lineHeight: number;
    zoom: number;
}

export const TextBlock = ({ name, id, text, lines, startIndex,selectionStart, selectionEnd, x, y, fontSize, lineHeight, zoom }: TextBlockProps) => {
    const [isCursorVisible, setIsCursorVisible] = useState(true);

    const scaledFontSizePx = ptToPx(fontSize) * zoom;
    const scaledLineHeightPx = scaledFontSizePx * lineHeight;

    const xPx = mmToPx(x, zoom);
    const yPx = mmToPx(y, zoom);


    // Ефект блимання курсора
    useEffect(() => {
        if (selectionEnd === null || selectionStart !== selectionEnd) {
            setIsCursorVisible(false);
            return;
        }

        // Примусово показуємо курсор під час будь-якого його руху або вводу тексту
        setIsCursorVisible(true);

        const interval = setInterval(() => {
            setIsCursorVisible(v => !v);
        }, 500);

        return () => clearInterval(interval);
    }, [selectionStart, selectionEnd]);


    // Обчислення координат курсора
    const cursorCoords = useMemo(() => {
        if (selectionEnd === null) {
            return null;
        }

        // Перевіряємо, чи знаходиться курсор взагалі на ЦІЙ сторінці
        const localIndex = selectionEnd - startIndex;
        const totalCharsInPage = lines.reduce((sum, line) => sum + line.charsConsumed, 0);

        if (localIndex >= 0 && localIndex <= totalCharsInPage) {
            const coords = getCursorCoordsFromIndex(lines, localIndex, fontSize, zoom, lineHeight);
            if (coords) {
                // Застосовуємо зум до координат курсора
                return {
                    x: coords.x,
                    y: coords.y
                };
            }
        }
        return null;
    }, [selectionEnd, startIndex, lines, fontSize, text, lineHeight, zoom]);


    // Розрахунок прямокутників виділення
    const selectionRects = useMemo(() => {
        if (selectionStart === null || selectionEnd === null || selectionStart === selectionEnd) {
            return [];
        }

        const minIndex = Math.min(selectionStart, selectionEnd);
        const maxIndex = Math.max(selectionStart, selectionEnd);

        const totalCharsInPage = lines.reduce((sum, line) => sum + line.charsConsumed, 0);
        const pageEndIndex = startIndex + totalCharsInPage;

        if (maxIndex <= startIndex || minIndex >= pageEndIndex) {
            return [];
        }

        const localStart = Math.max(0, minIndex - startIndex);
        const localEnd = Math.min(totalCharsInPage, maxIndex - startIndex);

        const rects = [];
        let currentCharsCount = 0;

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;
        context.font = `${scaledFontSizePx}px Arial`; // Обов'язково використовуємо шрифт із зумом

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const lineLength = line.charsConsumed;
            const lineStart = currentCharsCount;
            const lineEnd = currentCharsCount + lineLength;

            if (localStart < lineEnd && localEnd > lineStart) {
                // Обмежуємо виділення фактично відмальованим текстом (без невидимих пробілів/переносів)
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
                    // Якщо виділено лише невидимий пробіл після кінця рядка
                    startX = context.measureText(line.text).width;
                    width = context.measureText(" ").width;
                }

                // Додаємо візуальний "пробіл" в кінці рядка, якщо виділення переходить на наступний рядок
                if (localEnd >= lineEnd && width > 0) {
                    width += context.measureText(" ").width;
                }

                rects.push({
                    x: startX,
                    y: i * scaledLineHeightPx, // Використовуємо зумовану висоту
                    width: width,
                    height: scaledLineHeightPx // Використовуємо зумовану висоту
                });
            }
            currentCharsCount += lineLength;
        }
        return rects;
    }, [selectionStart, selectionEnd, startIndex, lines, scaledFontSizePx, scaledLineHeightPx]);


    return (
        <Group
            x={xPx}
            y={yPx}
            name={name}
            id={id}>
            {/* 1. Відмальовуємо фон виділення ПІД текстом */}
            {selectionRects.map((rect, i) => (
                <Rect
                    key={`sel-${i}`}
                    x={rect.x}
                    y={rect.y}
                    width={rect.width}
                    height={rect.height}
                    fill="rgba(0, 120, 215, 0.4)" // Синій колір, типовий для ОС
                />
            ))}

            <Text
                name={name}
                id={id}
                x={0}
                y={0}
                text={text}
                fontSize={scaledFontSizePx}
                fill="black"
                lineHeight={lineHeight}
            />

            {cursorCoords && isCursorVisible && (
                <Line
                    points={[
                        cursorCoords.x, cursorCoords.y,
                        cursorCoords.x, cursorCoords.y + scaledLineHeightPx
                    ]}
                    stroke="black"
                    strokeWidth={2 * zoom} // Товщина курсора адаптується до зуму
                />
            )}
        </Group>
    );
};