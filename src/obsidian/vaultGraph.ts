import type { App } from "obsidian";
import { createLinkCollector } from "../graph/data";
import type { GraphData, GraphNode } from "../types";

function stripOrderPrefix(segment: string) {
  // A leading year is a part of the name: "2024 Notes" and "2025 Notes" are different folders.
  const stripped = segment.replace(/^(?!(?:19|20)\d{2}(?!\d))\d+(?:[.]\d+)*(?:[.]\s*|\s+)/, "");
  return stripped || segment;
}

export function groupNameFor(path: string, depth = 1) {
  const folders = path.split("/").slice(0, -1);
  if (folders.length === 0) return "Root";
  const normalizedDepth = Number.isFinite(depth) ? Math.trunc(depth) : 1;
  const levels = Math.min(Math.max(normalizedDepth, 1), folders.length);
  return folders.slice(0, levels).map(stripOrderPrefix).join("/") || "Root";
}

export function buildVaultGraph(app: App, groupDepth = 1): GraphData {
  const files = app.vault.getMarkdownFiles();
  const nodes: GraphNode[] = files.map((file) => ({
    id: file.path,
    title: file.basename,
    path: file.path,
    group: groupNameFor(file.path, groupDepth),
  }));
  const nodeIds = new Set(nodes.map((node) => node.id));
  const links = createLinkCollector();

  for (const source of files) {
    const resolvedTargets = app.metadataCache.resolvedLinks[source.path] ?? {};
    for (const targetPath of Object.keys(resolvedTargets)) {
      if (nodeIds.has(targetPath)) links.add(source.path, targetPath);
    }
  }

  return { nodes, edges: links.edges };
}
