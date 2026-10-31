import { Group, Rect } from "react-konva";

interface PolygraphicalZonesParams {
    pageWidth: number;
    pageHeight: number;
    bleed: number;
    innerMargin: number;
    isRightPage: boolean;
}

const ZONE_COLOR = "#3A8381FF";

const PolygraphicalZones = ({
                                pageWidth,
                                pageHeight,
                                bleed,
                                innerMargin,
                                isRightPage
                            }: PolygraphicalZonesParams) => {
    const outerBleedX = isRightPage ?
        pageWidth - bleed
        : 0;
    const innerMarginX = isRightPage
        ? 0
        : pageWidth - innerMargin;

    return (
        <Group name="polygraphical-markers">
            <Rect
                width={pageWidth}
                height={bleed}
                x={0}
                y={0}
                fill={ZONE_COLOR}
            />

            <Rect
                width={pageWidth}
                height={bleed}
                x={0}
                y={pageHeight - bleed}
                fill={ZONE_COLOR}
            />

            <Rect
                width={bleed}
                height={pageHeight}
                x={outerBleedX}
                y={0}
                fill={ZONE_COLOR}
            />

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