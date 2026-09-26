import {Layer, Rect, Stage} from "react-konva";
import {mmToPx} from "./utils/DimensionsCalculator.ts";
import type {PageGeometry} from "../types/geometry.ts";
import {useState} from "react";
import PolygraphicalZones from "./PolygraphicalZones.tsx";

const Page = ({geometry}: {geometry: PageGeometry}) => {
    const bleed = mmToPx(geometry.bleed);

    const [pageWidth, setPageWidth] = useState(mmToPx(geometry.trimWidth) + bleed);
    const [pageHeight, setPageHeigth] = useState(mmToPx(geometry.trimHeight) + bleed * 2);

    const [innerMargin, setInnerMargin] = useState(mmToPx(geometry.margins.inner));


    return (
        <Stage width={pageWidth} height={pageHeight}>
            {/*Background layer*/}
            <Layer>
                <Rect
                    width={pageWidth}
                    height={pageHeight}
                    x={0}
                    y={0}
                    fill="#FFF"/>
            </Layer>
            <PolygraphicalZones
                pageWidth={pageWidth}
                pageHeight={pageHeight}
                bleed={bleed}
                innerMargin={innerMargin}
                isRightPage={geometry.isRightPage} />
        </Stage>
    );
}

export default Page;