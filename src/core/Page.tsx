import React from "react";
import {Layer, Rect, Stage} from "react-konva";

class Page extends React.Component {
    render() {
        return (
            <Stage width={500} height={500}>
                <Layer>
                    <Rect
                        width={500}
                        height={500}
                        x={0}
                        y={0}
                        fill="#FFF"/>
                </Layer>
            </Stage>
        );
    }
}

export default Page;