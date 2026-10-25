const INCH_IN_MM = 25.4;
const DEFAULT_WEB_DPI = 96;


export const mmToPx = (mm: number, zoom: number = 1, dpi: number = DEFAULT_WEB_DPI) : number => {
    return mm / INCH_IN_MM * dpi * zoom;
}

export const pxToMm = (px: number, zoom: number = 1, dpi: number = DEFAULT_WEB_DPI): number => {
    return px / (dpi * zoom) * INCH_IN_MM;
}

export function ptToPx(pt: number): number {
    return pt * (DEFAULT_WEB_DPI / 72);
}