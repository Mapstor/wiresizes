// The size a drawing's small text needs to read as 13 px on the narrowest phone (WSZ-053): the text scales with the drawing,
// and a drawing as wide as the page is 288 px wide on a 320 px screen.
export const phoneText = (drawingWidth: number): number => Math.round((13 * 100 * drawingWidth) / 288) / 100;
