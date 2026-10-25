import { useMemo, useState } from 'react';
import { Group, Layer, Stage } from "react-konva";
import type { PageGeometry } from "../types/geometry.ts";
import Spread from "./Spread.tsx";
import { TextBlock } from "../components/TextBlock/TextBlock.tsx";
import { mmToPx } from "./utils/DimensionsCalculator.ts";
import { paginateText } from "./utils/TextEngine/pagination.ts";
import { groupPagesIntoSpreads } from "./utils/PagesGroup.ts";
import { useViewport } from './hooks/useViewport.ts';
import { useTextInteraction } from './hooks/useTextInteraction.ts';

const pageGeometryTemplate: Omit<PageGeometry, 'id' | 'isRightPage'> = {
    trimWidth: 210,
    trimHeight: 297,
    bleed: 5,
    margins: {
        top: 10,
        bottom: 10,
        inner: 10,
        outer: 10,
    }
};

const Workspace = () => {
    const [fontSizePt] = useState(13);
    const [lineHeightMultiplier] = useState(1.2);

    // Інкапсульована логіка вікна та зуму
    const { zoom, stagePos, setStagePos, windowSize, isPanMode, onWheelZoom } = useViewport();

    // Обчислення розбивки тексту
    const [tempRawText, setTempRawText] = useState("");
    const pages = useMemo(() => {
        return paginateText(tempRawText, {
            baseGeometry: pageGeometryTemplate,
            fontSizePt,
            lineHeightMultiplier
        });
    }, [tempRawText, fontSizePt, lineHeightMultiplier]);

    const spreads = useMemo(() => groupPagesIntoSpreads(pages), [pages]);

    // Інкапсульована логіка взаємодії з текстом
    const {
        rawText,
        setRawText,
        selection,
        setSelection,
        idealXRef,
        hiddenInputRef,
        handleKeyDown,
        handleStagePointerDown,
        handleStagePointerMove,
        handleStagePointerUp
    } = useTextInteraction({ pages, zoom, fontSizePt, lineHeightMultiplier, isPanMode });

    // Синхронізуємо локальний стан з хуком для пагінації
    useMemo(() => setTempRawText(rawText), [rawText]);

    const VERTICAL_GAP = mmToPx(15, zoom);

    return (
        <div id="workspace">
            <textarea
                ref={hiddenInputRef}
                value={rawText}
                onChange={(e) => {
                    setRawText(e.target.value);
                    idealXRef.current = null;
                }}
                onKeyDown={handleKeyDown}
                onBlur={() => setSelection({ start: null, end: null })}
                id="text-input"
            />

            <Stage
                width={windowSize.windowWidth}
                height={windowSize.windowHeight}
                x={stagePos.x}
                y={stagePos.y}
                draggable={isPanMode}
                onDragEnd={(e) => setStagePos({ x: e.target.x(), y: e.target.y() })}
                onWheel={onWheelZoom}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onMouseLeave={handleStagePointerUp}
                style={{ cursor: isPanMode
                        ? 'grab'
                        : 'default' }}
            >
                <Layer>
                    {spreads.map((spread, index) => {
                        const spreadY = index * (mmToPx(pageGeometryTemplate.trimHeight) + VERTICAL_GAP) * zoom;
                        const TEXT_START_X_LEFT = pageGeometryTemplate.margins.outer;
                        const TEXT_START_X_RIGHT = pageGeometryTemplate.margins.inner;
                        const TEXT_START_Y = pageGeometryTemplate.margins.top;

                        return (
                            <Group key={spread.id} y={spreadY}>
                                <Spread
                                    zoom={zoom}
                                    leftPageGeometry={spread.leftPage?.geometry}
                                    rightPageGeometry={spread.rightPage?.geometry}
                                    leftPageContent={spread.leftPage && (
                                        <TextBlock
                                            name="page-text"
                                            id={spread.leftPage.startIndex.toString()}
                                            text={spread.leftPage.lines.map(line => line.text).join('\n')}
                                            lines={spread.leftPage.lines}
                                            startIndex={spread.leftPage.startIndex}
                                            selectionStart={selection.start}
                                            selectionEnd={selection.end}
                                            x={TEXT_START_X_LEFT}
                                            y={TEXT_START_Y}
                                            fontSize={fontSizePt}
                                            lineHeight={lineHeightMultiplier}
                                            zoom={zoom}
                                        />
                                    )}
                                    rightPageContent={spread.rightPage && (
                                        <TextBlock
                                            name="page-text"
                                            id={spread.rightPage.startIndex.toString()}
                                            text={spread.rightPage.lines.map(line => line.text).join('\n')}
                                            lines={spread.rightPage.lines}
                                            startIndex={spread.rightPage.startIndex}
                                            selectionStart={selection.start}
                                            selectionEnd={selection.end}
                                            x={TEXT_START_X_RIGHT}
                                            y={TEXT_START_Y}
                                            fontSize={fontSizePt}
                                            lineHeight={lineHeightMultiplier}
                                            zoom={zoom}
                                        />
                                    )}
                                />
                            </Group>
                        );
                    })}
                </Layer>
            </Stage>
        </div>
    );
};

export default Workspace;