import { Group, Rect } from "react-konva";

interface PolygraphicalZonesParams {
    pageWidth: number;
    pageHeight: number;
    bleed: number;
    innerMargin: number;
    isRightPage: boolean;
}

// Виносимо колір зон у константу для зручної зміни в майбутньому (наприклад, для темної теми)
const ZONE_COLOR = "#3A8381FF";

/**
 * Візуалізація поліграфічних зон (Overlay).
 * Відображає зони вильоту під обріз (Bleed) та сліпу зону згину корінця (Gutter/Inner Margin).
 */
const PolygraphicalZones = ({
                                pageWidth,
                                pageHeight,
                                bleed,
                                innerMargin,
                                isRightPage
                            }: PolygraphicalZonesParams) => {
    // Обчислюємо координати по осі X залежно від того, парна це чи непарна сторінка
    const outerBleedX = isRightPage ?
        pageWidth - bleed
        : 0;
    const innerMarginX = isRightPage
        ? 0
        : pageWidth - innerMargin;

    return (
        <Group name="polygraphical-markers">
            {/* Верхня зона під обріз */}
            <Rect
                width={pageWidth}
                height={bleed}
                x={0}
                y={0}
                fill={ZONE_COLOR}
            />

            {/* Нижня зона під обріз */}
            <Rect
                width={pageWidth}
                height={bleed}
                x={0}
                y={pageHeight - bleed}
                fill={ZONE_COLOR}
            />

            {/* Зовнішня зона під обріз (завжди з протилежного від корінця боку) */}
            <Rect
                width={bleed}
                height={pageHeight}
                x={outerBleedX}
                y={0}
                fill={ZONE_COLOR}
            />

            {/* Внутрішня сліпа зона (Gutter) — ховається у згин книги біля корінця */}
            <Rect
                width={innerMargin}
                height={pageHeight}
                x={innerMarginX}
                y={0}
                fill={ZONE_COLOR}
            />
        </Group>
    );
};

export default PolygraphicalZones;