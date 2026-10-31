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

const Page = ({
                  geometry,
                  pageWidthPx,
                  pageHeightPx,
                  zoom,
                  children
              }: PageProps) => {
    const bleedPx = mmToPx(geometry.bleed, zoom);
    const innerMarginPx = mmToPx(geometry.margins.inner, zoom);

    return (
        <Group width={pageWidthPx} height={pageHeightPx}>
            <Rect
                width={pageWidthPx}
                height={pageHeightPx}
                x={0}
                y={0}
                fill="#FFF"
                name="page-background"
            />

            <Group id={`page-content-${geometry.id}`}>
                {children}
            </Group>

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