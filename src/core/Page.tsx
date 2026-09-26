import {Layer, Rect, Stage} from "react-konva";
import {mmToPx} from "./utils/DimensionsCalculator.ts";
import type {PageGeometry} from "../types/geometry.ts";
import {useState} from "react";

const Page = ({geometry}: {geometry: PageGeometry}) => {
    const [pageWidth, setPageWidth] = useState(mmToPx(geometry.trimWidth));
    const [pageHeight, setPageHeigth] = useState(mmToPx(geometry.trimHeight));


    return (
        <Stage width={pageWidth} height={pageHeight}>
            <Layer>
                <Rect
                    width={pageWidth}
                    height={pageHeight}
                    x={0}
                    y={0}
                    fill="#FFF"/>
            </Layer>
            <Layer>
            </Layer>
        </Stage>
    );
}

export default Page;