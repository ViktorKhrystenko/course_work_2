const INCH_IN_MM = 25.4;
const DEFAULT_WEB_DPI = 96;


export const mmToPx = (mm: number, dpi: number = DEFAULT_WEB_DPI) : number => {
    return mm / INCH_IN_MM * dpi;
}

export const pxToMm = (px: number, dpi: number = DEFAULT_WEB_DPI): number => {
    return px / dpi * INCH_IN_MM;
}