import { useEffect, useMemo, useState } from "react";
import { Line } from "react-konva";
import type { WrappedLine } from "../../core/utils/TextEngine/types.ts";
import { getCursorCoordsFromIndex } from "../../core/utils/TextEngine/cursor.ts";

interface CursorProps {
    lines: WrappedLine[];
    startIndex: number;
    selectionStart: number | null;
    selectionEnd: number | null;
    fontSize: number;
    lineHeight: number;
    zoom: number;
    scaledLineHeightPx: number;
}

export const Cursor = ({
                           lines,
                           startIndex,
                           selectionStart,
                           selectionEnd,
                           fontSize,
                           lineHeight,
                           zoom,
                           scaledLineHeightPx
                       }: CursorProps) => {
    const [isCursorVisible, setIsCursorVisible] = useState(true);

    // Управління циклом блимання курсора (500 мс)
    useEffect(() => {
        if (selectionEnd === null || selectionStart !== selectionEnd) {
            setIsCursorVisible(false);
            return;
        }

        // Примусово показуємо курсор під час будь-якої зміни його позиції
        setIsCursorVisible(true);
        const interval = setInterval(() => {
            setIsCursorVisible((v) => !v);
        }, 500);

        return () => clearInterval(interval);
    }, [selectionStart, selectionEnd]);

    // Обчислення математичних координат каретки відносно поточного масштабу
    const cursorCoords = useMemo(() => {
        if (selectionEnd === null || selectionStart !== selectionEnd) {
            return null;
        }

        const localIndex = selectionEnd - startIndex;
        const totalCharsInPage = lines.reduce((sum, line) => sum + line.charsConsumed, 0);

        // Перевірка приналежності курсора до поточної сторінки
        if (localIndex >= 0 && localIndex <= totalCharsInPage) {
            const coords = getCursorCoordsFromIndex(lines, localIndex, fontSize, zoom, lineHeight);
            if (coords) {
                return { x: coords.x, y: coords.y };
            }
        }
        return null;
    }, [selectionStart, selectionEnd, startIndex, lines, fontSize, lineHeight, zoom]);

    if (!cursorCoords || !isCursorVisible) {
        return null;
    }

    return (
        <Line
            points={[
                cursorCoords.x, cursorCoords.y,
                cursorCoords.x, cursorCoords.y + scaledLineHeightPx
            ]}
            stroke="black"
            strokeWidth={Math.max(1, 1.5 * zoom)}
        />
    );
};