import {type ReactNode, useEffect, useState} from 'react';
import {Layer, Stage} from "react-konva";
import Konva from "konva";


const Workspace = ({children}: {children?: ReactNode}) => {
    const [zoom, setZoom] = useState(1);
    const [stagePos, setStagePos] = useState({x:0, y:0});

    const [windowSize, setWindowSize] = useState({
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight
    });

    useEffect(() => {
        const handleResize = () => setWindowSize({
            windowWidth: window.innerWidth,
            windowHeight: window.innerHeight
        });
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const onWheelZoom = (e: Konva.KonvaEventObject<WheelEvent>) => {
        e.evt.preventDefault();

        const stage = e.target.getStage();

        if (!stage) return;

        const zoomStep = 1.1;
        const oldScale = zoom;
        const pointer = stage.getPointerPosition();

        if (!pointer) return;

        const mousePointsTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
        }

        const isWheelScrollingUp = e.evt.deltaY > 0;
        const newScale = isWheelScrollingUp
            ? oldScale / zoomStep
            : oldScale * zoomStep;

        const limitedZoom = Math.max(0.1, Math.min(newScale, 5));

        setZoom(limitedZoom);

        setStagePos({
            x: pointer.x - mousePointsTo.x * limitedZoom,
            y: pointer.y - mousePointsTo.y * limitedZoom,
        });
    }

    return (
        <Stage
            width={windowSize.windowWidth}
            height={window.innerHeight}
            x={stagePos.x}
            y={stagePos.y}
            draggable={true}
            onDragEnd={(e) => {
                setStagePos({x: e.target.x(), y: e.target.y()});
            }}
            onWheel={onWheelZoom}
        >
            <Layer>
                {children}
            </Layer>
        </Stage>
    );
};

export default Workspace;