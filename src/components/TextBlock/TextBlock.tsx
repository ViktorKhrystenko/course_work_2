import { Group, Text } from 'react-konva';
import { mmToPx, ptToPx } from "../../core/utils/DimensionsCalculator";
import type { WrappedLine } from "../../core/utils/TextEngine/types.ts";
import { SelectionLayer } from "./SelectionLayer";
import { Cursor } from "./Cursor";

export interface TextBlockProps {
    name?: string;
    id?: string;
    text: string;
    lines: WrappedLine[];
    startIndex: number;
    selectionStart: number | null;
    selectionEnd: number | null;
    x: number;
    y: number;
    fontSize: number;
    lineHeight: number;
    zoom: number;
}

export const TextBlock = ({
                              name,
                              id,
                              text,
                              lines,
                              startIndex,
                              selectionStart,
                              selectionEnd,
                              x,
                              y,
                              fontSize,
                              lineHeight,
                              zoom
                          }: TextBlockProps) => {
    // Базові розрахунки розмірів з урахуванням поточного масштабу (zoom)
    const scaledFontSizePx = ptToPx(fontSize) * zoom;
    const scaledLineHeightPx = scaledFontSizePx * lineHeight;

    const xPx = mmToPx(x, zoom);
    const yPx = mmToPx(y, zoom);

    return (
        <Group x={xPx} y={yPx} name={name} id={id}>
            <SelectionLayer
                lines={lines}
                startIndex={startIndex}
                selectionStart={selectionStart}
                selectionEnd={selectionEnd}
                scaledFontSizePx={scaledFontSizePx}
                scaledLineHeightPx={scaledLineHeightPx}
            />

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

            <Cursor
                lines={lines}
                startIndex={startIndex}
                selectionStart={selectionStart}
                selectionEnd={selectionEnd}
                fontSize={fontSize}
                lineHeight={lineHeight}
                zoom={zoom}
                scaledLineHeightPx={scaledLineHeightPx}
            />
        </Group>
    );
};