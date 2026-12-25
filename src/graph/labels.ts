export type LabelBox = {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Labels with a higher priority take the place first. */
  priority: number;
};

const GAP = 3;

function touch(a: LabelBox, b: LabelBox) {
  return a.left < b.right + GAP && b.left < a.right + GAP && a.top < b.bottom + GAP && b.top < a.bottom + GAP;
}

/** Decides which labels to hide so that the rest do not cover each other or leave the free area. */
export function hiddenLabels(boxes: readonly LabelBox[], area: { left: number; right: number; bottom: number }) {
  const hidden = new Set<string>();
  const shown: LabelBox[] = [];
  for (const box of [...boxes].sort((a, b) => b.priority - a.priority)) {
    const outside = box.left < area.left || box.right > area.right || box.bottom > area.bottom;
    if (outside || shown.some((other) => touch(box, other))) hidden.add(box.id);
    else shown.push(box);
  }
  return hidden;
}
