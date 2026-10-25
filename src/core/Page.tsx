import {Rect, Group} from "react-konva";
import {mmToPx} from "./utils/DimensionsCalculator.ts";
import type {PageGeometry} from "../types/geometry.ts";
import PolygraphicalZones from "./PolygraphicalZones.tsx";
import React from "react";

interface PageProps {
    geometry: PageGeometry;
    pageWidthPx: number;
    pageHeightPx: number;
    zoom: number;
    children?: React.ReactNode;
}

const Page = ({geometry, pageWidthPx, pageHeightPx, zoom, children}: PageProps) => {
    const bleed = mmToPx(geometry.bleed, zoom);

    const innerMargin = mmToPx(geometry.margins.inner, zoom);


    return (
        <Group width={pageWidthPx} height={pageHeightPx}>
            {/*Background layer*/}
            <Rect
                width={pageWidthPx}
                height={pageHeightPx}
                x={0}
                y={0}
                fill="#FFF"
                name="page-background"/>

            <Group id={`page-content-${geometry.id}`}>
                {children}
            </Group>

            <PolygraphicalZones
                pageWidth={pageWidthPx}
                pageHeight={pageHeightPx}
                bleed={bleed}
                innerMargin={innerMargin}
                isRightPage={geometry.isRightPage} />
        </Group>
    );
}

export default Page;