import React from "react";
import { Group } from "react-konva";
import { mmToPx } from "./utils/DimensionsCalculator.ts";
import Page from "./Page.tsx";
import type { PageGeometry } from "../types/geometry.ts";

export interface SpreadProps {
    leftPageGeometry?: PageGeometry;
    rightPageGeometry?: PageGeometry;
    zoom: number;
    leftPageContent?: React.ReactNode;
    rightPageContent?: React.ReactNode;
}

// Візуальна відстань між лівою та правою сторінкою розвороту в міліметрах
const PAGE_MARGIN_MM = 15;

/**
 * Компонент розвороту (Spread).
 * Відповідає за правильне горизонтальне позиціонування лівої та правої сторінок.
 * Керує передачею відмасштабованих розмірів (width/height) до дочірніх компонентів Page.
 */
const Spread = ({
                    leftPageGeometry,
                    rightPageGeometry,
                    zoom,
                    leftPageContent,
                    rightPageContent
                }: SpreadProps) => {
    // Якщо розворот порожній (помилка даних), не рендеримо нічого
    if (!leftPageGeometry && !rightPageGeometry) {
        return null;
    }

    // Фізичні розміри сторінок у книзі завжди однакові, тому беремо ту, що існує
    const activePage = leftPageGeometry || rightPageGeometry;

    // Конвертація загальних розмірів сторінки (TrimBox) у пікселі для передачі в Page
    const pageWidthPx = mmToPx(activePage!.trimWidth, zoom);
    const pageHeightPx = mmToPx(activePage!.trimHeight, zoom);

    // Розрахунок точки початку правої сторінки (ширина лівої сторінки + UI-відступ)
    const pageMarginPx = mmToPx(PAGE_MARGIN_MM, zoom);
    const rightPageOffsetX = pageWidthPx + pageMarginPx;

    return (
        <Group name="spread-container">
            {/* Ліва сторінка (починається з локального x = 0) */}
            {leftPageGeometry && (
                <Group
                    id={`left-page-wrapper-${leftPageGeometry.id}`}
                    x={0}
                    y={0}
                    // For future

                    // clipX={0}
                    // clipY={0}
                    // clipWidth={pageWidthPx}
                    // clipHeight={pageHeightPx}
                >
                    <Page
                        geometry={leftPageGeometry}
                        pageWidthPx={pageWidthPx}
                        pageHeightPx={pageHeightPx}
                        zoom={zoom}
                    >
                        {leftPageContent}
                    </Page>
                </Group>
            )}

            {/* Права сторінка (зміщена вправо на ширину лівої сторінки та відступ) */}
            {rightPageGeometry && (
                <Group
                    id={`right-page-wrapper-${rightPageGeometry.id}`}
                    x={rightPageOffsetX}
                    y={0}
                    // For future

                    // clipX={0}
                    // clipY={0}
                    // clipWidth={pageWidthPx}
                    // clipHeight={pageHeightPx}
                >
                    <Page
                        geometry={rightPageGeometry}
                        pageWidthPx={pageWidthPx}
                        pageHeightPx={pageHeightPx}
                        zoom={zoom}
                    >
                        {rightPageContent}
                    </Page>
                </Group>
            )}
        </Group>
    );
};

export default Spread;
