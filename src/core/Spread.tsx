import {mmToPx} from "./utils/DimensionsCalculator.ts";
import {Group} from "react-konva";
import Page from "./Page.tsx";
import type {PageGeometry} from "../types/geometry.ts";

interface SpreadProps {
    leftPageGeometry?: PageGeometry;
    rightPageGeometry?: PageGeometry;
    zoom: number;
    leftPageContent?: React.ReactNode;
    rightPageContent?: React.ReactNode;
}

const Spread = ({leftPageGeometry, rightPageGeometry, zoom, leftPageContent, rightPageContent}: SpreadProps) => {
    if (!leftPageGeometry && !rightPageGeometry) {
        return null;
    }

    const PAGE_MARGIN_MM = 15;
    const pageMarginPx = mmToPx(PAGE_MARGIN_MM, zoom);

    const page = leftPageGeometry || rightPageGeometry;

    const pageWidthPx = mmToPx(page!.trimWidth, zoom);
    const pageHeightPx = mmToPx(page!.trimHeight, zoom);

    const rightPageOffsetX = pageWidthPx + pageMarginPx;

    return (
        <Group>
            {/* Left Page */}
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
                        {/* For future content and full spread illustrations */}
                        <Group>
                            {leftPageContent}
                        </Group>
                    </Page>
                </Group>
            )}


            {/* Right Page */}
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
                        {/* For future content and full spread illustrations */}
                        <Group>
                            {rightPageContent}
                        </Group>
                    </Page>
                </Group>
            )}
        </Group>
    );
};

export default Spread;