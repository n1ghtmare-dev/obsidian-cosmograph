import { Quaternion, Vector3 } from "three";

const axis = new Vector3();
const turn = new Quaternion();

/**
 * Turns the sphere around the axes of the screen, so its front always moves right and down by the given angles.
 * Adding to Euler angles instead would turn it around its own tilted axis, which runs backwards once it is upside down.
 */
export function turnOnScreen(rotation: Quaternion, right: number, down: number) {
  const angle = Math.hypot(right, down);
  if (angle === 0) return;
  axis.set(down / angle, right / angle, 0);
  rotation.premultiply(turn.setFromAxisAngle(axis, angle)).normalize();
}
