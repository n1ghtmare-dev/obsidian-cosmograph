export const MIN_CAMERA_Z = 7.1;
export const MAX_CAMERA_Z = 26;

export function clampZoom(z: number) {
  return Math.min(MAX_CAMERA_Z, Math.max(MIN_CAMERA_Z, z));
}

/** Spreading the fingers brings the camera closer, in proportion to the distance between them. */
export function pinchZoom(startZ: number, startDistance: number, distance: number) {
  if (startDistance <= 0 || distance <= 0) return startZ;
  return clampZoom(startZ * (startDistance / distance));
}

/** Keeps the relative zoom when the panel switches between its narrow and wide defaults. */
export function rescaleZoom(z: number, previousDefault: number, nextDefault: number) {
  return previousDefault === nextDefault ? z : clampZoom(z * (nextDefault / previousDefault));
}

/** Vertical size of the view at a distance of 1 for the 42 degree camera. */
const VIEW_HEIGHT = 2 * Math.tan((42 * Math.PI) / 360);
/** The sphere together with its mountains and the glowing rim. */
const VISIBLE_RADIUS = 3.72;

export type Area = { x: number; y: number; width: number; height: number };
export type Framing = { x: number; y: number; zoom: number };

/** Size of the planet on the screen in pixels. */
export function planetDiameter(viewHeight: number, cameraZ: number) {
  return (viewHeight * 2 * VISIBLE_RADIUS) / (Math.sqrt(cameraZ ** 2 - VISIBLE_RADIUS ** 2) * VIEW_HEIGHT);
}

/** Centers the planet in the free area and fits it there. Offsets are in pixels, to the left and up. */
export function frameArea(view: { width: number; height: number }, area: Area, cameraZ: number, maxZoom: number): Framing {
  const room = Math.min(area.width * 0.96, area.height * 0.95);
  return {
    x: view.width / 2 - (area.x + area.width / 2),
    y: view.height / 2 - (area.y + area.height / 2),
    zoom: Math.min(maxZoom, Math.max(0.45, room / planetDiameter(view.height, cameraZ))),
  };
}
