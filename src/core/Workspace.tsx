import {useEffect, useMemo, useRef, useState} from 'react';
import {Group, Layer, Stage} from "react-konva";
import Konva from "konva";
import type {PageGeometry} from "../types/geometry.ts";
import Spread from "./Spread.tsx";
import {TextBlock} from "../components/TextBlock.tsx";
import {mmToPx} from "./utils/DimensionsCalculator.ts";
import {
    getCharIndexFromClick,
    getCursorCoordsFromIndex,
    getVerticalNavigationIndex,
    paginateText
} from "./utils/TextEngine.ts";
import {groupPagesIntoSpreads} from "./utils/PagesGroup.ts";
import type {KonvaEventObject} from "konva/lib/Node";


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
}


const Workspace = () => {
    const [zoom, setZoom] = useState(1);
    const [stagePos, setStagePos] = useState({x:0, y:0});
    const [selection, setSelection] = useState<{ start: number | null, end: number | null }>({ start: null, end: null });
    const [isSelecting, setIsSelecting] = useState(false);
    const [rawText, setRawText] = useState("");
    const [fontSizePt, setFontSizePt] = useState(13);
    const [lineHeightMultiplier, setLineHeightMultiplier] = useState(1.2);
    const [windowSize, setWindowSize] = useState({
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight
    });
    const [isPanMode, setIsPanMode] = useState(false);

    const hiddenInputRef = useRef<HTMLTextAreaElement>(null);
    const idealXRef = useRef<number | null>(null);
    const dragStartCaretRef = useRef<number | null>(null);

    const VERTICAL_GAP = mmToPx(15, zoom);


    const pages = useMemo(() => {
        return paginateText(rawText, {
            baseGeometry: pageGeometryTemplate,
            fontSizePt: fontSizePt,
            lineHeightMultiplier: lineHeightMultiplier
        });
    }, [rawText, fontSizePt, lineHeightMultiplier]);

    const spreads = useMemo(() => {
        return groupPagesIntoSpreads(pages);
    }, [pages]);


    useEffect(() => {
        const handleResize = () => setWindowSize({
            windowWidth: window.innerWidth,
            windowHeight: window.innerHeight
        });
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);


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

    useEffect(() => {
        // 2. Оновлена логіка синхронізації
        const syncSelection = () => {
            requestAnimationFrame(() => {
                if (hiddenInputRef.current && document.activeElement === hiddenInputRef.current) {
                    setSelection({
                        start: hiddenInputRef.current.selectionStart,
                        end: hiddenInputRef.current.selectionEnd
                    });
                    // Якщо start !== end, значить маємо виділений текст.
                }
            });
        };

        document.addEventListener('selectionchange', syncSelection);

        return () => {
            document.removeEventListener('selectionchange', syncSelection);
        };
    }, []);


    // const syncCaretPosition = (e?: React.SyntheticEvent<HTMLTextAreaElement>) => {
    //     const target = (e?.target as HTMLTextAreaElement) || hiddenInputRef.current;
    //     if (target) {
    //         setCaretPosition(target.selectionStart);
    //     }
    // };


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


    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault(); // Забороняємо браузеру рухати курсор самостійно

            if (selection.start === null || selection.end === null) {
                return;
            }

            const el = hiddenInputRef.current;
            if (!el) {
                return;
            }

            // 1. Визначаємо, де знаходиться рухома каретка, а де нерухомий якір
            const isBackward = el.selectionDirection === 'backward';
            const currentCaret = isBackward
                ? selection.start
                : selection.end;
            const currentAnchor = isBackward
                ? selection.end
                : selection.start;

            if (idealXRef.current === null) {
                // Обчислюємо X лише при першому вертикальному кроці
                const currentPage = pages.find(p =>
                    selection.end! >= p.startIndex
                    && selection.end! <= p.startIndex + p.lines.reduce((sum, l) => sum + l.charsConsumed, 0));
                const coords = currentPage
                    ? getCursorCoordsFromIndex(currentPage.lines, selection.end! - currentPage.startIndex, fontSizePt, zoom)
                    : null;
                idealXRef.current = coords
                    ? coords.x
                    : 0;
            }

            const newCaret = getVerticalNavigationIndex(
                pages,
                currentCaret,
                e.key === 'ArrowUp' ? 'up' : 'down',
                fontSizePt,
                zoom,
                idealXRef.current
            );

            // Синхронно оновлюємо DOM-інпут та React-стан
            if (hiddenInputRef.current) {
                if (e.shiftKey) {
                    // Якір залишається на місці, каретка рухається.
                    // Нативний API вимагає, щоб start завжди був <= end.
                    const minIndex = Math.min(currentAnchor, newCaret);
                    const maxIndex = Math.max(currentAnchor, newCaret);
                    const direction = newCaret < currentAnchor
                        ? "backward"
                        : "forward";

                    hiddenInputRef.current.setSelectionRange(minIndex, maxIndex, direction);
                    setSelection({ start: minIndex, end: maxIndex });
                } else {
                    // Якщо Shift не натиснуто - схлопуємо виділення
                    hiddenInputRef.current.setSelectionRange(newCaret, newCaret, "forward");
                    setSelection({ start: newCaret, end: newCaret });
                }
            }
        }
        else {
            idealXRef.current = null;
        }
    };

    // Допоміжна утиліта для отримання індексу з події миші
    // 1. Оновлена допоміжна утиліта для отримання індексу з події миші
    const getIndexFromPointerEvent = (e: KonvaEventObject<PointerEvent | MouseEvent>): number | null => {
        const stage = e.target.getStage();
        if (!stage) {
            return null;
        }

        let textNode = e.target;

        // НОВЕ: Якщо клік був по фону сторінки, шукаємо текстовий блок, що належить цій сторінці
        if (textNode.name() === 'page-background') {
            let parent = textNode.parent;
            let foundTextNode = null;

            // Піднімаємось по дереву груп Konva, поки не знайдемо наш текст
            while (parent && !foundTextNode) {
                foundTextNode = parent.findOne('.page-text'); // Шукає елемент з name="page-text"
                parent = parent.parent;
            }

            if (foundTextNode) {
                textNode = foundTextNode as Konva.Shape;
            } else {
                return null; // Якщо текст не знайдено (хоча він там завжди є)
            }
        }

        if (textNode.name() !== 'page-text') {
            return null;
        }

        const pointerPos = stage.getPointerPosition();
        if (!pointerPos) {
            return null;
        }

        const transform = textNode.getAbsoluteTransform().copy();
        transform.invert();
        const localPos = transform.point(pointerPos);

        const unzoomedX = localPos.x / zoom;
        const unzoomedY = localPos.y / zoom;

        const startIndex = parseInt(textNode.id() || '0', 10);
        const targetPage = pages.find(p => p.startIndex === startIndex);
        if (!targetPage) {
            return null;
        }

        const relativeCharIndex = getCharIndexFromClick(
            targetPage.lines,
            unzoomedX,
            unzoomedY,
            fontSizePt,
            lineHeightMultiplier
        );

        return startIndex + relativeCharIndex;
    };


    // 2. Оновлений обробник натискання
    const handleStagePointerDown = (e: KonvaEventObject<PointerEvent>) => {
        idealXRef.current = null;
        if (isPanMode) {
            return;
        }

        const stage = e.target.getStage();
        if (!stage) {
            return;
        }

        // Якщо клікнули суто по сірому робочому столу навколо сторінок - знімаємо фокус
        if (e.target === stage) {
            hiddenInputRef.current?.blur();
            return;
        }

        // Якщо клікнули по самому тексту АБО по білому фону сторінки
        if (e.target.name() === 'page-text' || e.target.name() === 'page-background') {
            const index = getIndexFromPointerEvent(e);
            if (index !== null) {
                setIsSelecting(true);
                dragStartCaretRef.current = index;

                if (hiddenInputRef.current) {
                    e.evt.preventDefault();
                    hiddenInputRef.current.focus({ preventScroll: true });
                    hiddenInputRef.current.setSelectionRange(index, index);
                    setSelection({ start: index, end: index });
                }
            }
        }
    };

    // 3. Оновлений обробник руху миші (для виділення)
    const handleStagePointerMove = (e: KonvaEventObject<PointerEvent>) => {
        if (!isSelecting || dragStartCaretRef.current === null || isPanMode) return;

        // Також дозволяємо тягнути мишу по білому фону сторінки
        if (e.target.name() === 'page-text' || e.target.name() === 'page-background') {
            const currentIndex = getIndexFromPointerEvent(e);
            if (currentIndex !== null && hiddenInputRef.current) {
                const start = dragStartCaretRef.current;
                const end = currentIndex;

                hiddenInputRef.current.setSelectionRange(
                    Math.min(start, end),
                    Math.max(start, end),
                    start > end ? "backward" : "forward"
                );
                setSelection({ start, end });
            }
        }
    };

    const handleStagePointerUp = () => {
        setIsSelecting(false);
        dragStartCaretRef.current = null;
    };


    // const handleStageClick = (e: KonvaEventObject<MouseEvent>) => {
    //     idealXRef.current = null;
    //
    //     if (isPanMode) {
    //         return;
    //     }
    //     const stage = e.target.getStage();
    //     if (!stage) {
    //         return;
    //     }
    //
    //     if (e.target === stage || e.target.name() === 'page-background') {
    //         hiddenInputRef.current?.blur();
    //         return;
    //     }
    //
    //     console.log(e.target.name());
    //
    //     if (e.target.name() === 'page-text') {
    //         const textNode = e.target;
    //         const pointerPos = stage.getPointerPosition();
    //
    //         if (!pointerPos) {
    //             console.log(321);
    //             return;
    //         }
    //
    //         const transform = textNode.getAbsoluteTransform().copy();
    //         transform.invert();
    //         const localPos = transform.point(pointerPos);
    //
    //         const unzoomedX = localPos.x / zoom;
    //         const unzoomedY = localPos.y / zoom;
    //
    //         const startIndex = parseInt(textNode.id() || '0', 10);
    //
    //         const targetPage = pages.find(p => p.startIndex === startIndex);
    //         if (!targetPage) {
    //             return;
    //         }
    //
    //         const relativeCharIndex = getCharIndexFromClick(
    //             targetPage.lines,
    //             unzoomedX,
    //             unzoomedY,
    //             fontSizePt,
    //             lineHeightMultiplier
    //         );
    //
    //         const globalCaretPosition = startIndex + relativeCharIndex;
    //
    //         const textarea = hiddenInputRef.current;
    //
    //         if (textarea) {
    //             e.evt.preventDefault();
    //             textarea.focus({ preventScroll: true });
    //             textarea.setSelectionRange(globalCaretPosition, globalCaretPosition);
    //             setCaretPosition(globalCaretPosition);
    //         }
    //     }
    // };



    return (
        <div id={"workspace"}>
            <textarea
                ref={hiddenInputRef}
                value={rawText}
                onChange={(e) => {
                    setRawText(e.target.value);
                    idealXRef.current = null;
                }}
                onKeyDown={handleKeyDown}
                onBlur={() => setSelection({ start: null, end: null })}
                id={"text-input"}
            />

            <Stage
                width={windowSize.windowWidth}
                height={window.innerHeight}
                x={stagePos.x}
                y={stagePos.y}
                draggable={isPanMode}
                onDragEnd={(e) => {
                    setStagePos({x: e.target.x(), y: e.target.y()});
                }}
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

                        const TEXT_START_X_LEFT_PAGE = pageGeometryTemplate.margins.outer;
                        const TEXT_START_X_RIGHT_PAGE = pageGeometryTemplate.margins.inner;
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
                                            x={TEXT_START_X_LEFT_PAGE}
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
                                            x={TEXT_START_X_RIGHT_PAGE}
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