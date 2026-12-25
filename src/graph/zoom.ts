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
