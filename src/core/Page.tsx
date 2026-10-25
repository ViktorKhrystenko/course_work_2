import React from "react";
import { Rect, Group } from "react-konva";
import { mmToPx } from "./utils/DimensionsCalculator.ts";
import type { PageGeometry } from "../types/geometry.ts";
import PolygraphicalZones from "./PolygraphicalZones.tsx";

export interface PageProps {
    geometry: PageGeometry;
    pageWidthPx: number;
    pageHeightPx: number;
    zoom: number;
    children?: React.ReactNode;
}

/**
 * Компонент фізичної сторінки (Page).
 * Відповідає за правильне відмальовування шарів сторінки згідно з поліграфічними стандартами (DTP).
 * Гарантує правильний Z-index: фон завжди знизу, контент посередині, а зони вильоту (Bleed/Gutter) - зверху.
 */
const Page = ({
                  geometry,
                  pageWidthPx,
                  pageHeightPx,
                  zoom,
                  children
              }: PageProps) => {
    // Конвертація поліграфічних міліметрів у екранні пікселі для передачі в Overlay
    const bleedPx = mmToPx(geometry.bleed, zoom);
    const innerMarginPx = mmToPx(geometry.margins.inner, zoom);

    return (
        <Group width={pageWidthPx} height={pageHeightPx}>
            {/* 1. Шар фону: Найнижчий рівень. Імітує білий аркуш паперу */}
            <Rect
                width={pageWidthPx}
                height={pageHeightPx}
                x={0}
                y={0}
                fill="#FFF"
                name="page-background"
            />

            {/* 2. Шар контенту: Містить текстові блоки та майбутні ілюстрації */}
            <Group id={`page-content-${geometry.id}`}>
                {children}
            </Group>

            {/* 3. Шар поліграфічних маркерів: Найвищий рівень (Overlay).
                Перекриває контент напівпрозорими зонами для візуалізації сліпої зони та обрізу */}
            <PolygraphicalZones
                pageWidth={pageWidthPx}
                pageHeight={pageHeightPx}
                bleed={bleedPx}
                innerMargin={innerMarginPx}
                isRightPage={geometry.isRightPage}
            />
        </Group>
    );
};

export default Page;