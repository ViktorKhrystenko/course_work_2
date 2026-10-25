import type { PagedTextResult } from "./TextEngine/types.ts";

/**
 * Структура даних розвороту (Spread).
 * Використовується для попарного відмальовування лівої та правої сторінок
 * поруч у єдиному координатному просторі редактора.
 */
export interface SpreadData {
    id: string;
    leftPage?: PagedTextResult;
    rightPage?: PagedTextResult;
}

/**
 * Групує плоский масив згенерованих сторінок у розвороти.
 *
 * Алгоритм враховує класичний поліграфічний стандарт:
 * 1. Перша сторінка (титул) зазвичай є правою (Recto) і не має лівої пари.
 * 2. Кожна наступна ліва сторінка (Verso) починає новий розворот.
 * 3. Права сторінка завершує поточний розворот і додає його до масиву.
 *
 * @param pages Масив сторінок з текстом, розрахованих рушієм пагінації.
 * @returns Масив розворотів (SpreadData) для передачі в UI.
 */
export function groupPagesIntoSpreads(pages: PagedTextResult[]): SpreadData[] {
    const spreads: SpreadData[] = [];
    let currentSpread: SpreadData = { id: crypto.randomUUID() };

    for (const page of pages) {
        if (page.geometry.isRightPage) {
            // Права сторінка завжди завершує поточний розворот.
            // Це також коректно обробляє першу сторінку книги (титулку).
            currentSpread.rightPage = page;
            spreads.push(currentSpread);

            // Створюємо порожній контейнер для наступного розвороту
            currentSpread = { id: crypto.randomUUID() };
        } else {
            // Ліва сторінка лише починає новий розворот і чекає на праву пару
            currentSpread.leftPage = page;
        }
    }

    // Якщо остання сторінка книги була лівою, вона не потрапила в масив у циклі,
    // оскільки ми не зустріли праву сторінку, яка б її "закрила". Додаємо її примусово.
    if (currentSpread.leftPage && !currentSpread.rightPage) {
        spreads.push(currentSpread);
    }

    return spreads;
}