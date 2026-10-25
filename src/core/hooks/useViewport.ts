import { useState, useEffect } from 'react';
import Konva from 'konva';

export const useViewport = () => {
    const [zoom, setZoom] = useState(1);
    const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
    const [isPanMode, setIsPanMode] = useState(false);
    const [windowSize, setWindowSize] = useState({
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight
    });

    // Відстеження розміру вікна
    useEffect(() => {
        const handleResize = () => setWindowSize({
            windowWidth: window.innerWidth,
            windowHeight: window.innerHeight
        });
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    // Активація режиму панорамування клавішею Control/Meta
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.metaKey) setIsPanMode(true);
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.metaKey) setIsPanMode(false);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    // Масштабування відносно позиції курсора (Pointer-centric zoom)
    const onWheelZoom = (e: Konva.KonvaEventObject<WheelEvent>) => {
        e.evt.preventDefault();
        const stage = e.target.getStage();
        if (!stage) {
            return;
        }

        const zoomStep = 1.1;
        const oldScale = zoom;
        const pointer = stage.getPointerPosition();

        if (!pointer) {
            return;
        }

        const mousePointsTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
        };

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
    };

    return {
        zoom,
        stagePos,
        setStagePos,
        windowSize,
        isPanMode,
        onWheelZoom
    };
};