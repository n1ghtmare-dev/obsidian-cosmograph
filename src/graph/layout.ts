import * as THREE from "three";
import type { GraphEdge, GraphNode } from "../types";

/** Part of the sphere that is covered by folders. The rest is the space between them. */
const COVERED_AREA = 0.76;
/** Extra area for every folder, in notes, so that a folder with one note is still visible. */
const MIN_FOLDER_NOTES = 1.5;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Links pull notes together during the first steps, the rest only evens out the spacing. */
const LINK_STEPS = 22;
const SETTLE_STEPS = 26;

export type SphereLayout = {
  /** Unit directions of the folder centers by group name. */
  centers: Map<string, THREE.Vector3>;
  /** Angular radius of every folder. */
  radii: Map<string, number>;
  /** Unit directions of the notes by id. */
  notes: Map<string, THREE.Vector3>;
};

/** Two stable numbers from 0 to 1 for a name: the same note always starts from the same place. */
function stablePair(value: string): [number, number] {
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995);
    b ^= b >>> 15;
  }
  const mix = (hash: number) => {
    let mixed = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
  };
  return [mix(a), mix(b)];
}

function tangents(center: THREE.Vector3) {
  const helper = Math.abs(center.y) > 0.88 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3().crossVectors(center, helper).normalize();
  return [a, new THREE.Vector3().crossVectors(center, a).normalize()] as const;
}

/** Gives every folder a circle with an area in proportion to its notes and moves the circles apart. */
function placeFolders(groups: ReadonlyArray<readonly [string, readonly GraphNode[]]>) {
  const total = groups.reduce((sum, [, notes]) => sum + notes.length + MIN_FOLDER_NOTES, 0);
  const radii = groups.map(([, notes]) => (
    Math.acos(1 - 2 * COVERED_AREA * ((notes.length + MIN_FOLDER_NOTES) / Math.max(total, 1)))
  ));
  const centers = groups.map(([name]) => {
    const [u, v] = stablePair(name);
    const y = 1 - 2 * u;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    return new THREE.Vector3(Math.cos(v * Math.PI * 2) * ring, y, Math.sin(v * Math.PI * 2) * ring);
  });

  const steps = Math.max(12, Math.min(240, Math.round(6_000_000 / Math.max(1, groups.length ** 2))));
  const cosines = radii.map(Math.cos);
  const sines = radii.map(Math.sin);
  const moves = centers.map(() => new THREE.Vector3());
  const away = new THREE.Vector3();
  for (let step = 0; step < steps; step += 1) {
    let settled = true;
    for (let i = 0; i < centers.length; i += 1) {
      for (let j = i + 1; j < centers.length; j += 1) {
        const together = radii[i] + radii[j];
        if (together < Math.PI && centers[i].dot(centers[j]) <= cosines[i] * cosines[j] - sines[i] * sines[j]) continue;
        const angle = centers[i].angleTo(centers[j]);
        const overlap = together - angle;
        if (overlap <= 0.002) continue;
        settled = false;
        away.subVectors(centers[i], centers[j]);
        if (away.lengthSq() < 1e-8) away.copy(tangents(centers[i])[0]);
        away.normalize();
        // A small folder gives way to a large one.
        const shareI = radii[j] / (radii[i] + radii[j]);
        moves[i].addScaledVector(away, overlap * 0.4 * shareI);
        moves[j].addScaledVector(away, -overlap * 0.4 * (1 - shareI));
      }
    }
    if (settled) break;
    centers.forEach((center, index) => {
      center.add(moves[index].clampLength(0, 0.2)).normalize();
      moves[index].set(0, 0, 0);
    });
  }
  return { centers, radii };
}

/**
 * Spreads notes evenly over the area of their folder and keeps linked notes close.
 * Every note starts from a place that depends only on its path, so one new note moves only its neighbours.
 */
export function layoutSphere(
  groups: ReadonlyArray<readonly [string, readonly GraphNode[]]>,
  edges: readonly GraphEdge[],
): SphereLayout {
  const { centers, radii } = placeFolders(groups);
  const count = groups.reduce((sum, [, notes]) => sum + notes.length, 0);
  // Folder centers come first: they stay in place and keep notes from covering them.
  const offset = groups.length;
  const size = offset + count;
  const x = new Float64Array(size);
  const y = new Float64Array(size);
  const z = new Float64Array(size);
  const folder = new Int32Array(size);
  const indexById = new Map<string, number>();

  let cursor = offset;
  groups.forEach(([, notes], groupIndex) => {
    const center = centers[groupIndex];
    const [tangentA, tangentB] = tangents(center);
    x[groupIndex] = center.x;
    y[groupIndex] = center.y;
    z[groupIndex] = center.z;
    folder[groupIndex] = groupIndex;
    const capHeight = 1 - Math.cos(radii[groupIndex]);
    notes.forEach((note) => {
      const [u, v] = stablePair(note.id);
      const cos = 1 - u * capHeight;
      const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
      const angle = v * Math.PI * 2;
      const a = Math.cos(angle) * sin;
      const b = Math.sin(angle) * sin;
      x[cursor] = center.x * cos + tangentA.x * a + tangentB.x * b;
      y[cursor] = center.y * cos + tangentA.y * a + tangentB.y * b;
      z[cursor] = center.z * cos + tangentA.z * a + tangentB.z * b;
      folder[cursor] = groupIndex;
      indexById.set(note.id, cursor);
      cursor += 1;
    });
  });

  const spacing = Math.min(0.5, Math.sqrt((4 * Math.PI * COVERED_AREA) / Math.max(1, size)) * 1.02);
  const degree = new Uint32Array(size);
  const links: Array<[number, number]> = [];
  for (const edge of edges) {
    const source = indexById.get(edge.source);
    const target = indexById.get(edge.target);
    if (source === undefined || target === undefined || source === target) continue;
    links.push([source, target]);
    degree[source] += 1;
    degree[target] += 1;
  }

  const cellsPerSide = Math.max(1, Math.min(128, Math.floor(2 / spacing)));
  const cellSize = 2.0001 / cellsPerSide;
  const cellOf = (value: number) => Math.min(cellsPerSide - 1, Math.max(0, Math.floor((value + 1) / cellSize)));
  const heads = new Int32Array(cellsPerSide ** 3);
  const next = new Int32Array(size);
  const cells = new Int32Array(size);
  // Half of the neighbouring cells: every pair is met once.
  const neighbours: Array<[number, number, number]> = [];
  for (let gx = -1; gx <= 1; gx += 1) {
    for (let gy = -1; gy <= 1; gy += 1) {
      for (let gz = -1; gz <= 1; gz += 1) {
        if (gx > 0 || (gx === 0 && (gy > 0 || (gy === 0 && gz > 0)))) neighbours.push([gx, gy, gz]);
      }
    }
  }
  const dx = new Float64Array(size);
  const dy = new Float64Array(size);
  const dz = new Float64Array(size);

  const pushApart = (index: number, first: number) => {
    for (let other = first; other !== -1; other = next[other]) {
      let ox = x[index] - x[other];
      let oy = y[index] - y[other];
      let oz = z[index] - z[other];
      let squared = ox * ox + oy * oy + oz * oz;
      if (squared >= spacing * spacing) continue;
      if (squared < 1e-12) {
        const angle = other * GOLDEN_ANGLE;
        ox = Math.cos(angle) * 1e-3;
        oy = Math.sin(angle) * 1e-3;
        oz = 1e-3;
        squared = 2e-6;
      }
      const distance = Math.sqrt(squared);
      const push = (0.42 * (spacing - distance)) / distance;
      dx[index] += ox * push; dy[index] += oy * push; dz[index] += oz * push;
      dx[other] -= ox * push; dy[other] -= oy * push; dz[other] -= oz * push;
    }
  };

  // A very large vault starts dense enough to need fewer steps.
  const effort = size > 6_000 ? 0.6 : 1;
  const linkSteps = Math.round(LINK_STEPS * effort);
  const steps = linkSteps + Math.round(SETTLE_STEPS * effort);
  for (let step = 0; step < steps; step += 1) {
    dx.fill(0);
    dy.fill(0);
    dz.fill(0);

    if (step < linkSteps) {
      for (const [a, b] of links) {
        const lx = x[b] - x[a];
        const ly = y[b] - y[a];
        const lz = z[b] - z[a];
        const distance = Math.sqrt(lx * lx + ly * ly + lz * lz);
        if (distance <= spacing * 1.4) continue;
        const pull = (0.09 * (distance - spacing * 1.4)) / distance;
        const pullA = pull / Math.sqrt(degree[a]);
        const pullB = pull / Math.sqrt(degree[b]);
        dx[a] += lx * pullA; dy[a] += ly * pullA; dz[a] += lz * pullA;
        dx[b] -= lx * pullB; dy[b] -= ly * pullB; dz[b] -= lz * pullB;
      }
    }

    heads.fill(-1);
    for (let index = 0; index < size; index += 1) {
      const cell = (cellOf(x[index]) * cellsPerSide + cellOf(y[index])) * cellsPerSide + cellOf(z[index]);
      cells[index] = cell;
      next[index] = heads[cell];
      heads[cell] = index;
    }
    for (let index = 0; index < size; index += 1) {
      const cell = cells[index];
      const cz = cell % cellsPerSide;
      const cy = Math.floor(cell / cellsPerSide) % cellsPerSide;
      const cx = Math.floor(cell / (cellsPerSide * cellsPerSide));
      pushApart(index, next[index]);
      for (const [gx, gy, gz] of neighbours) {
        const ax = cx + gx;
        const ay = cy + gy;
        const az = cz + gz;
        if (ax >= cellsPerSide || ay < 0 || ay >= cellsPerSide || az < 0 || az >= cellsPerSide) continue;
        pushApart(index, heads[(ax * cellsPerSide + ay) * cellsPerSide + az]);
      }
    }

    const limit = spacing * 0.5;
    for (let index = offset; index < size; index += 1) {
      const length = Math.sqrt(dx[index] ** 2 + dy[index] ** 2 + dz[index] ** 2);
      const scale = length > limit ? limit / length : 1;
      let nx = x[index] + dx[index] * scale;
      let ny = y[index] + dy[index] * scale;
      let nz = z[index] + dz[index] * scale;
      const norm = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= norm;
      ny /= norm;
      nz /= norm;

      // Keep the note inside its folder.
      const group = folder[index];
      const cos = nx * x[group] + ny * y[group] + nz * z[group];
      const maxCos = Math.cos(radii[group]);
      if (cos < maxCos) {
        const sx = nx - x[group] * cos;
        const sy = ny - y[group] * cos;
        const sz = nz - z[group] * cos;
        const side = Math.sqrt(sx * sx + sy * sy + sz * sz);
        if (side > 1e-9) {
          const sin = Math.sqrt(Math.max(0, 1 - maxCos * maxCos)) / side;
          nx = x[group] * maxCos + sx * sin;
          ny = y[group] * maxCos + sy * sin;
          nz = z[group] * maxCos + sz * sin;
        }
      }
      x[index] = nx;
      y[index] = ny;
      z[index] = nz;
    }
  }

  const notes = new Map<string, THREE.Vector3>();
  indexById.forEach((index, id) => notes.set(id, new THREE.Vector3(x[index], y[index], z[index])));
  return {
    centers: new Map(groups.map(([name], index) => [name, centers[index]])),
    radii: new Map(groups.map(([name], index) => [name, radii[index]])),
    notes,
  };
}
