export type LabelBox = {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Labels with a higher priority take the place first. */
  priority: number;
  /** The note the user is looking at is shown whatever happens. */
  pinned?: boolean;
};

const GAP = 3;

function touch(a: LabelBox, b: LabelBox) {
  return a.left < b.right + GAP && b.left < a.right + GAP && a.top < b.bottom + GAP && b.top < a.bottom + GAP;
}

/** Decides which labels to hide so that the rest do not cover each other or leave the free area. */
export function hiddenLabels(boxes: readonly LabelBox[], area: { left: number; right: number; bottom: number }) {
  const hidden = new Set<string>();
  const shown: LabelBox[] = [];
  const ordered = [...boxes].sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false) || b.priority - a.priority);
  for (const box of ordered) {
    const outside = box.left < area.left || box.right > area.right || box.bottom > area.bottom;
    if (!box.pinned && (outside || shown.some((other) => touch(box, other)))) hidden.add(box.id);
    else shown.push(box);
  }
  return hidden;
}
