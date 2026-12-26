import assert from "node:assert/strict";
import test from "node:test";
import { buildNoteAdjacency, focusDistances, focusedNoteCount, normalizeFocusDepth } from "../src/graph/focus";
import { glowFactor, lineOpacity, noteLight, notePointScale, performanceProfileFor, sampleEvenly } from "../src/graph/performance";
import { buildGraphLookup } from "../src/graph/lookup";
import { createTranslator, detectLocale, formatClusterNotePath, formatCount, formatGraphStatus } from "../src/i18n";
import { createLinkCollector, displayGroupName, findNotes, nodeMatches, sameGraphData } from "../src/graph/data";
import { hiddenLabels } from "../src/graph/labels";
import { layoutSphere } from "../src/graph/layout";
import { Euler, Quaternion, Vector3 } from "three";
import { turnOnScreen } from "../src/graph/rotation";
import { clampZoom, frameArea, MAX_CAMERA_Z, MIN_CAMERA_Z, pinchZoom, planetDiameter, rescaleZoom } from "../src/graph/zoom";
import { buildVaultGraph, groupNameFor } from "../src/obsidian/vaultGraph";
import type { GraphData, GraphNode } from "../src/types";

test("keeps the current top-level grouping at depth one", () => {
  assert.equal(groupNameFor("Projects/CosmoGraph/Ideas.md"), "Projects");
});

test("splits clusters by nested folders at greater depths", () => {
  assert.equal(groupNameFor("Projects/CosmoGraph/Ideas.md", 2), "Projects/CosmoGraph");
  assert.equal(groupNameFor("Projects/CosmoGraph/Research/Ideas.md", 3), "Projects/CosmoGraph/Research");
});

test("clamps depth to available folders and handles root notes", () => {
  assert.equal(groupNameFor("Decisions/Choice.md", 3), "Decisions");
  assert.equal(groupNameFor("Inbox.md", 3), "Root");
});

test("strips ordering prefixes while preserving numeric folder names", () => {
  assert.equal(groupNameFor("10. Projects/20 Alpha/Ideas.md", 2), "Projects/Alpha");
  assert.equal(groupNameFor("10 Projects/20 Alpha/Ideas.md", 2), "Projects/Alpha");
  assert.equal(groupNameFor("10. Projects/10.20 IT Projects/Ideas.md", 2), "Projects/IT Projects");
  assert.equal(groupNameFor("10. Projects/10.40.001 Indigo Media/Ideas.md", 2), "Projects/Indigo Media");
  assert.equal(groupNameFor("Archive/2025/January.md", 2), "Archive/2025");
  assert.equal(groupNameFor("Archive/2026/January.md", 2), "Archive/2026");
});

test("normalizes invalid and fractional depths", () => {
  assert.equal(groupNameFor("Projects/Alpha/Ideas.md", Number.NaN), "Projects");
  assert.equal(groupNameFor("Projects/Alpha/Ideas.md", 2.9), "Projects/Alpha");
});

const focusGraph: GraphData = {
  nodes: [
    { id: "a", title: "A", path: "Projects/A.md", group: "Projects" },
    { id: "b", title: "B", path: "Projects/B.md", group: "Projects" },
    { id: "c", title: "C", path: "Resources/C.md", group: "Resources" },
    { id: "d", title: "D", path: "Archive/D.md", group: "Archive" },
  ],
  edges: [
    { source: "a", target: "b" },
    { source: "b", target: "c" },
    { source: "c", target: "d" },
  ],
};

test("builds a note neighborhood without expanding through its folder cluster", () => {
  const adjacency = buildNoteAdjacency(focusGraph);
  const distances = focusDistances(focusGraph, focusGraph.nodes[0], 2, adjacency);
  assert.deepEqual([...(adjacency.get("b") ?? [])].sort(), ["a", "c"]);
  assert.equal(distances.get("a"), 0);
  assert.equal(distances.get("b"), 1);
  assert.equal(distances.get("c"), 2);
  assert.equal(distances.has("d"), false);
  assert.equal(distances.get("@cluster/Projects"), 1);
  assert.equal(focusedNoteCount(focusGraph, distances), 3);
});

test("starts cluster focus from every note in that cluster", () => {
  const cluster: GraphNode = {
    id: "@cluster/Projects",
    title: "Projects",
    path: "2 заметки в кластере",
    group: "Projects",
    kind: "cluster",
  };
  const distances = focusDistances(focusGraph, cluster, 2);
  assert.equal(distances.get(cluster.id), 0);
  assert.equal(distances.get("a"), 1);
  assert.equal(distances.get("b"), 1);
  assert.equal(distances.get("c"), 2);
});

test("clamps focus depth to the supported range", () => {
  assert.equal(normalizeFocusDepth(0), 1);
  assert.equal(normalizeFocusDepth(2.8), 2);
  assert.equal(normalizeFocusDepth(99), 3);
});

test("selects an adaptive rendering profile for the vault size", () => {
  assert.equal(performanceProfileFor(800).tier, "full");
  assert.equal(performanceProfileFor(801).tier, "balanced");
  assert.equal(performanceProfileFor(5_000).tier, "balanced");
  assert.equal(performanceProfileFor(5_001).tier, "massive");
});

test("samples large edge collections deterministically", () => {
  const sampled = sampleEvenly(Array.from({ length: 10 }, (_, index) => index), 4);
  assert.deepEqual(sampled, [0, 2, 5, 7]);
  assert.deepEqual(sampleEvenly([1, 2], 4), [1, 2]);
  assert.deepEqual(sampleEvenly([1, 2], 0), []);
});

test("precomputes graph lookups used by the details panel", () => {
  const lookup = buildGraphLookup(focusGraph);
  assert.equal(lookup.incomingCounts.get("b"), 1);
  assert.equal(lookup.outgoingCounts.get("b"), 1);
  assert.deepEqual(lookup.nodesByGroup.get("Projects")?.map((node) => node.id), ["a", "b"]);
  assert.equal(lookup.incidentEdgesByGroup.get("Projects"), 2);
  assert.equal(lookup.incidentEdgesByGroup.get("Resources"), 2);
});

test("uses English by default and detects Russian Obsidian locales", () => {
  assert.equal(detectLocale("en-US"), "en");
  assert.equal(detectLocale("de"), "en");
  assert.equal(detectLocale(null), "en");
  assert.equal(detectLocale("ru"), "ru");
  assert.equal(detectLocale("ru-RU"), "ru");
  assert.equal(detectLocale("ru_RU"), "ru");
});

test("translates interface copy and formats localized counts", () => {
  assert.equal(createTranslator("en")("allNotes"), "All notes");
  assert.equal(createTranslator("ru")("allNotes"), "Все заметки");
  assert.equal(formatGraphStatus("en", 1, 2), "1 note · 2 links");
  assert.equal(formatGraphStatus("ru", 2, 5), "2 заметки · 5 связей");
  assert.equal(formatCount("ru", 21, "note"), "21 заметка");
  assert.equal(formatClusterNotePath("en", 3), "3 notes in cluster");
});

test("keeps digits that are part of a folder name", () => {
  assert.equal(displayGroupName("2025"), "2025");
  assert.equal(displayGroupName("3D Models"), "3D Models");
  assert.equal(displayGroupName("1C"), "1C");
  assert.equal(displayGroupName("Projects/Alpha"), "Alpha");
});

test("does not merge folders that differ only by year", () => {
  assert.equal(groupNameFor("2024 Notes/A.md"), "2024 Notes");
  assert.equal(groupNameFor("2025 Notes/A.md"), "2025 Notes");
  assert.equal(groupNameFor("2025.01 Reports/A.md"), "2025.01 Reports");
});

test("counts both directions of a mutual link", () => {
  const links = createLinkCollector();
  links.add("a", "b");
  links.add("a", "b");
  links.add("b", "a");
  links.add("b", "c");
  links.add("c", "c");
  assert.deepEqual(links.edges, [
    { source: "a", target: "b", mutual: true },
    { source: "b", target: "c" },
  ]);
  const lookup = buildGraphLookup({ nodes: focusGraph.nodes, edges: links.edges });
  assert.equal(lookup.incomingCounts.get("a"), 1);
  assert.equal(lookup.outgoingCounts.get("a"), 1);
  assert.equal(lookup.incomingCounts.get("b"), 1);
  assert.equal(lookup.outgoingCounts.get("b"), 2);
});

test("builds mutual links from the Obsidian metadata cache", () => {
  const file = (path: string) => ({ path, basename: path.split("/").at(-1)!.replace(/\.md$/, "") });
  const app = {
    vault: { getMarkdownFiles: () => [file("X/A.md"), file("X/B.md")] },
    metadataCache: { resolvedLinks: { "X/A.md": { "X/B.md": 2, "pic.png": 1 }, "X/B.md": { "X/A.md": 1 } } },
  } as unknown as Parameters<typeof buildVaultGraph>[0];
  assert.deepEqual(buildVaultGraph(app).edges, [{ source: "X/A.md", target: "X/B.md", mutual: true }]);
});

test("detects whether a refresh changes the graph", () => {
  const copy = structuredClone(focusGraph);
  assert.equal(sameGraphData(focusGraph, copy), true);
  copy.nodes[0].group = "Moved";
  assert.equal(sameGraphData(focusGraph, copy), false);
  assert.equal(sameGraphData(focusGraph, { ...focusGraph, edges: focusGraph.edges.slice(1) }), false);
  assert.equal(sameGraphData(focusGraph, {
    ...focusGraph,
    edges: focusGraph.edges.map((edge, index) => index === 0 ? { ...edge, mutual: true } : edge),
  }), false);
});

test("filters by the exact folder and combines it with search", () => {
  const node: GraphNode = { id: "n", title: "Project plan", path: "Archive/Project plan.md", group: "Archive" };
  assert.equal(nodeMatches(node, "", null), true);
  assert.equal(nodeMatches(node, "project", null), true);
  assert.equal(nodeMatches(node, "", "Project"), false);
  assert.equal(nodeMatches(node, "", "Archive"), true);
  assert.equal(nodeMatches(node, "missing", "Archive"), false);
});

test("zooms with a pinch and stays inside the limits", () => {
  assert.equal(pinchZoom(12, 100, 200), MIN_CAMERA_Z);
  assert.equal(pinchZoom(16, 100, 200), 8);
  assert.equal(pinchZoom(12, 200, 100), 24);
  assert.equal(pinchZoom(12, 0, 100), 12);
  assert.equal(clampZoom(100), MAX_CAMERA_Z);
});

test("the sphere follows the pointer however it is turned", () => {
  const start = [new Euler(), new Euler(Math.PI, 0, 0), new Euler(2, 1.2, -2.5), new Euler(0, Math.PI, 0), new Euler(-1.6, 0.4, 3)];
  start.forEach((euler) => {
    ([[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1], [0.07, -0.07]] as const).forEach(([right, down]) => {
      const rotation = new Quaternion().setFromEuler(euler);
      const front = new Vector3(0, 0, 1).applyQuaternion(rotation.clone().invert());
      turnOnScreen(rotation, right, down);
      front.applyQuaternion(rotation);
      assert.ok(Math.abs(front.x - right) < 0.001 && Math.abs(front.y + down) < 0.001);
    });
  });
});

test("keeps the zoom when the panel is resized", () => {
  assert.equal(rescaleZoom(8, 12, 12), 8);
  const narrow = rescaleZoom(8, 12, 21.5);
  assert.ok(narrow > 14 && narrow < 15);
  assert.ok(Math.abs(rescaleZoom(narrow, 21.5, 12) - 8) < 1e-9);
});

test("keeps the total light of a large vault constant", () => {
  assert.equal(noteLight(0), 1);
  assert.equal(noteLight(250), 1);
  assert.equal(notePointScale(250), 1);
  assert.equal(lineOpacity(750), 0.25);
  for (const notes of [900, 3_000]) {
    assert.ok(Math.abs(notes * notePointScale(notes) ** 2 - 450) < 1e-6);
  }
  assert.equal(notePointScale(1_000_000), 0.3);
  assert.ok(Math.abs(9_000 * lineOpacity(9_000) - 1_500 * 0.25) < 1e-6);
});

function folderGroups(sizes: number[]) {
  return sizes.map((size, folder): [string, GraphNode[]] => [`F${folder}`, Array.from({ length: size }, (_, index) => {
    const path = `F${folder}/note ${index}.md`;
    return { id: path, title: path, path, group: `F${folder}` };
  })]);
}

test("fills the whole folder area instead of lining notes up on a ring", () => {
  const groups = folderGroups([333, 333, 100, 5, 1]);
  const layout = layoutSphere(groups, []);
  for (const [name, notes] of groups.slice(0, 3)) {
    const radius = layout.radii.get(name)!;
    const distances = notes.map((note) => layout.notes.get(note.id)!.angleTo(layout.centers.get(name)!) / radius);
    assert.ok(Math.max(...distances) <= 1.0001);
    // The inner half of the radius holds about a quarter of the area.
    const inner = distances.filter((distance) => distance < 0.5).length / notes.length;
    assert.ok(inner > 0.17 && inner < 0.34, `${name}: ${inner}`);
  }
});

test("keeps folders and notes apart", () => {
  const groups = folderGroups([333, 200, 100, 50, 20, 5, 1, 1]);
  const layout = layoutSphere(groups, []);
  for (let i = 0; i < groups.length; i += 1) {
    for (let j = i + 1; j < groups.length; j += 1) {
      const [a, b] = [groups[i][0], groups[j][0]];
      const gap = layout.centers.get(a)!.angleTo(layout.centers.get(b)!) - layout.radii.get(a)! - layout.radii.get(b)!;
      assert.ok(gap > -0.06, `${a} ${b}: ${gap}`);
    }
  }
  const places = [...layout.notes.values()];
  const even = Math.sqrt((4 * Math.PI * 0.76) / places.length);
  const nearest = places.map((place) => Math.min(...places.filter((other) => other !== place).map((other) => place.distanceTo(other))));
  assert.ok(nearest.filter((distance) => distance > even * 0.6).length > places.length * 0.95);
});

test("brings linked notes closer and keeps places when a note is added", () => {
  const groups = folderGroups([200, 200]);
  const link = { source: "F0/note 0.md", target: "F0/note 1.md" };
  const apart = layoutSphere(groups, []);
  const linked = layoutSphere(groups, [link]);
  const distance = (layout: typeof apart) => layout.notes.get(link.source)!.distanceTo(layout.notes.get(link.target)!);
  assert.ok(distance(linked) < distance(apart));

  const path = "F0/new.md";
  const grown = layoutSphere([["F0", [...groups[0][1], { id: path, title: path, path, group: "F0" }]], groups[1]], []);
  const moves = [...apart.notes].map(([id, place]) => place.angleTo(grown.notes.get(id)!)).sort((a, b) => a - b);
  assert.ok(moves[Math.floor(moves.length / 2)] < 0.06, String(moves[Math.floor(moves.length / 2)]));
  assert.deepEqual(layoutSphere(groups, []).notes, apart.notes);
});

test("handles an empty vault and a single note", () => {
  assert.equal(layoutSphere([], []).notes.size, 0);
  const place = layoutSphere(folderGroups([1]), []).notes.get("F0/note 0.md")!;
  assert.ok(Math.abs(place.length() - 1) < 1e-9);
});

test("reads the glow setting and falls back to the original look", () => {
  assert.equal(glowFactor(100), 1);
  assert.equal(glowFactor(0), 0);
  assert.equal(glowFactor(500), 2);
  assert.equal(glowFactor(-5), 0);
  assert.equal(glowFactor(undefined), 1);
  assert.equal(glowFactor(Number.NaN), 1);
});

test("puts the best search matches first", () => {
  const note = (title: string, group = "A"): GraphNode => ({ id: `${group}/${title}`, title, path: `${group}/${title}.md`, group });
  const notes = [note("Unplanned"), note("My plan"), note("Planet"), note("Plan"), note("Other", "Plans"), note("Else")];
  assert.deepEqual(findNotes(notes, "plan", null, 9).map((node) => node.title), ["Plan", "Planet", "My plan", "Unplanned", "Other"]);
  assert.deepEqual(findNotes(notes, "plan", "A", 2).map((node) => node.title), ["Plan", "Planet"]);
  assert.deepEqual(findNotes(notes, "zzz", null, 9), []);
});

test("moves the planet to the free area and makes it as large as fits", () => {
  const view = { width: 1400, height: 820 };
  const whole = frameArea(view, { x: 0, y: 0, ...view }, 12, 1);
  assert.deepEqual(whole, { x: 0, y: 0, zoom: 1 });

  const free = { x: 0, y: 0, width: 1028, height: 820 };
  const beside = frameArea(view, free, 12, 1.3);
  assert.equal(beside.x, 186);
  assert.ok(beside.zoom > 1.05);

  for (const area of [free, { ...free, width: 520 }, { ...free, height: 300 }]) {
    const { x, y, zoom } = frameArea(view, area, 12, 1.3);
    const radius = (planetDiameter(view.height, 12) * zoom) / 2;
    assert.ok(view.width / 2 - x + radius <= area.x + area.width);
    assert.ok(view.height / 2 - y + radius <= area.y + area.height || zoom === 0.45);
  }
});

test("hides labels that cover more important ones or leave the free area", () => {
  const box = (id: string, left: number, top: number, priority: number) => (
    { id, left, top, right: left + 60, bottom: top + 14, priority }
  );
  const everywhere = { left: -Infinity, right: Infinity, bottom: Infinity };
  assert.deepEqual([...hiddenLabels([box("note", 20, 5, 100), box("folder", 0, 0, 500), box("far", 200, 0, 1)], everywhere)], ["note"]);
  assert.deepEqual([...hiddenLabels([box("folder", 0, 0, 500), box("selected", 10, 4, 2000)], everywhere)], ["folder"]);
  assert.deepEqual([...hiddenLabels([box("a", 0, 0, 1), box("b", 80, 0, 1), box("c", 300, 0, 1)], { left: 20, right: 320, bottom: 400 })].sort(), ["a", "c"]);
});
