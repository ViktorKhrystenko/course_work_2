import {Layer, Rect} from "react-konva";

interface PolygraphicalZonesParams {
    pageWidth: number;
    pageHeight: number;
    bleed: number;
    innerMargin: number;
    isRightPage: boolean;
}

const PolygraphicalZones = ({pageWidth, pageHeight, bleed, innerMargin, isRightPage}: PolygraphicalZonesParams) => {
    return (
        <>
            <Layer>
                {/*Top bleed*/}
                <Rect
                    width={pageWidth}
                    height={bleed}
                    x={0}
                    y={0}
                    fill="#3A8381FF" />

                {/*Bottom bleed*/}
                <Rect
                    width={pageWidth}
                    height={bleed}
                    x={0}
                    y={pageHeight - bleed}
                    fill="#3A8381FF" />

                {isRightPage
                    ? <>
                        {/*Outer bleed*/}
                        <Rect
                            width={bleed}
                            height={pageHeight}
                            x={0}
                            y={0}
                            fill="#3A8381FF" />

                        {/*Inner margin*/}
                        <Rect
                            width={innerMargin}
                            height={pageHeight}
                            x={pageWidth - innerMargin}
                            y={0}
                            fill="#3A8381FF" />
                    </>
                    : <>
                        {/*Outer bleed*/}
                        <Rect
                            width={bleed}
                            height={pageHeight}
                            x={pageWidth - bleed}
                            y={0}
                            fill="#3A8381FF" />

                        {/*Inner margin*/}
                        <Rect
                            width={innerMargin}
                            height={pageHeight}
                            x={0}
                            y={0}
                            fill="#3A8381FF" />
                    </>
                }
            </Layer>
        </>
    );
};

export default PolygraphicalZones;