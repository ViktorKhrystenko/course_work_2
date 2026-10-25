import { useState, useEffect, useRef } from 'react';
import type { KonvaEventObject } from 'konva/lib/Node';
import Konva from 'konva';
import type { PagedTextResult } from '../utils/TextEngine/types';
import { getCharIndexFromClick, getCursorCoordsFromIndex, getVerticalNavigationIndex } from '../utils/TextEngine/cursor';

interface UseTextInteractionProps {
    pages: PagedTextResult[];
    zoom: number;
    fontSizePt: number;
    lineHeightMultiplier: number;
    isPanMode: boolean;
}

export const useTextInteraction = ({ pages, zoom, fontSizePt, lineHeightMultiplier, isPanMode }: UseTextInteractionProps) => {
    const [rawText, setRawText] = useState("");
    const [selection, setSelection] = useState<{ start: number | null, end: number | null }>({ start: null, end: null });
    const [isSelecting, setIsSelecting] = useState(false);

    const hiddenInputRef = useRef<HTMLTextAreaElement>(null);
    const idealXRef = useRef<number | null>(null);
    const dragStartCaretRef = useRef<number | null>(null);

    // Синхронізація нативного виділення textarea з React-станом
    useEffect(() => {
        const syncSelection = () => {
            requestAnimationFrame(() => {
                if (hiddenInputRef.current && document.activeElement === hiddenInputRef.current) {
                    setSelection({
                        start: hiddenInputRef.current.selectionStart,
                        end: hiddenInputRef.current.selectionEnd
                    });
                }
            });
        };

        document.addEventListener('selectionchange', syncSelection);
        return () => document.removeEventListener('selectionchange', syncSelection);
    }, []);

    // Обробка навігації клавіатурою (вгору/вниз)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();

            if (selection.start === null || selection.end === null) {
                return;
            }
            const el = hiddenInputRef.current;
            if (!el) {
                return;
            }

            const isBackward = el.selectionDirection === 'backward';
            const currentCaret = isBackward
                ? selection.start
                : selection.end;
            const currentAnchor = isBackward
                ? selection.end
                : selection.start;

            if (idealXRef.current === null) {
                const currentPage = pages.find(p =>
                    currentCaret >= p.startIndex &&
                    currentCaret <= p.startIndex + p.lines.reduce((sum, l) => sum + l.charsConsumed, 0)
                );

                const coords = currentPage
                    ? getCursorCoordsFromIndex(currentPage.lines, currentCaret - currentPage.startIndex, fontSizePt, zoom)
                    : null;

                idealXRef.current = coords
                    ? coords.x
                    : 0;
            }

            const newCaret = getVerticalNavigationIndex(
                pages,
                currentCaret,
                e.key === 'ArrowUp'
                    ? 'up'
                    : 'down',
                fontSizePt,
                zoom,
                idealXRef.current
            );

            if (hiddenInputRef.current) {
                if (e.shiftKey) {
                    const minIndex = Math.min(currentAnchor, newCaret);
                    const maxIndex = Math.max(currentAnchor, newCaret);
                    const direction = newCaret < currentAnchor
                        ? "backward"
                        : "forward";

                    hiddenInputRef.current.setSelectionRange(minIndex, maxIndex, direction);
                    setSelection({ start: minIndex, end: maxIndex });
                } else {
                    hiddenInputRef.current.setSelectionRange(newCaret, newCaret, "forward");
                    setSelection({ start: newCaret, end: newCaret });
                }
            }
        } else {
            idealXRef.current = null;
        }
    };

    // Допоміжна функція перекладу координат кліку в індекс тексту
    const getIndexFromPointerEvent = (e: KonvaEventObject<PointerEvent | MouseEvent>): number | null => {
        const stage = e.target.getStage();
        if (!stage) {
            return null;
        }

        let textNode = e.target;

        if (textNode.name() === 'page-background') {
            let parent = textNode.parent;
            let foundTextNode = null;

            while (parent && !foundTextNode) {
                foundTextNode = parent.findOne('.page-text');
                parent = parent.parent;
            }

            if (foundTextNode) {
                textNode = foundTextNode as Konva.Shape;
            } else {
                return null;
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

    const handleStagePointerDown = (e: KonvaEventObject<PointerEvent>) => {
        idealXRef.current = null;
        if (isPanMode) {
            return;
        }

        const stage = e.target.getStage();
        if (!stage) {
            return;
        }

        if (e.target === stage) {
            hiddenInputRef.current?.blur();
            return;
        }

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

    const handleStagePointerMove = (e: KonvaEventObject<PointerEvent>) => {
        if (!isSelecting || dragStartCaretRef.current === null || isPanMode) {
            return;
        }

        if (e.target.name() === 'page-text' || e.target.name() === 'page-background') {
            const currentIndex = getIndexFromPointerEvent(e);
            if (currentIndex !== null && hiddenInputRef.current) {
                const start = dragStartCaretRef.current;
                const end = currentIndex;

                hiddenInputRef.current.setSelectionRange(
                    Math.min(start, end),
                    Math.max(start, end),
                    start > end
                        ? "backward"
                        : "forward"
                );
                setSelection({ start, end });
            }
        }
    };

    const handleStagePointerUp = () => {
        setIsSelecting(false);
        dragStartCaretRef.current = null;
    };

    return {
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
    };
};