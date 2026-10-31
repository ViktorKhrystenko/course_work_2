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

const PAGE_MARGIN_MM = 15;

const Spread = ({
                    leftPageGeometry,
                    rightPageGeometry,
                    zoom,
                    leftPageContent,
                    rightPageContent
                }: SpreadProps) => {
    if (!leftPageGeometry && !rightPageGeometry) {
        return null;
    }

    const activePage = leftPageGeometry || rightPageGeometry;

    const pageWidthPx = mmToPx(activePage!.trimWidth, zoom);
    const pageHeightPx = mmToPx(activePage!.trimHeight, zoom);

    const pageMarginPx = mmToPx(PAGE_MARGIN_MM, zoom);
    const rightPageOffsetX = pageWidthPx + pageMarginPx;

    return (
        <Group name="spread-container">
            {leftPageGeometry && (
                <Group
                    id={`left-page-wrapper-${leftPageGeometry.id}`}
                    x={0}
                    y={0}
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

            {rightPageGeometry && (
                <Group
                    id={`right-page-wrapper-${rightPageGeometry.id}`}
                    x={rightPageOffsetX}
                    y={0}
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
