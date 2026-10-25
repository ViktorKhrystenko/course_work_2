export interface PageGeometry {
    id: string;

    trimWidth: number;
    trimHeight: number;

    bleed: number;

    margins: {
        top: number;
        bottom: number;
        inner: number;
        outer: number;
    };

    isRightPage: boolean;
}
