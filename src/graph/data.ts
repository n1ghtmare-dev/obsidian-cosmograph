import type { GraphData, GraphEdge, GraphNode } from "../types";

/** Folder names arrive without ordering prefixes, so only the last path segment is needed. */
export function displayGroupName(group: string) {
  return group.split("/").at(-1) || group;
}

/** Stores one edge per pair of notes and remembers when both notes link to each other. */
export function createLinkCollector() {
  const edgesByPair = new Map<string, GraphEdge>();
  const edges: GraphEdge[] = [];
  return {
    edges,
    add(source: string, target: string) {
      if (source === target) return;
      const key = source < target ? `${source}\u0000${target}` : `${target}\u0000${source}`;
      const existing = edgesByPair.get(key);
      if (!existing) {
        const edge: GraphEdge = { source, target };
        edgesByPair.set(key, edge);
        edges.push(edge);
      } else if (existing.source === target) {
        existing.mutual = true;
      }
    },
  };
}

export function sameGraphData(a: GraphData, b: GraphData) {
  return a.nodes.length === b.nodes.length
    && a.edges.length === b.edges.length
    && a.nodes.every((node, index) => {
      const other = b.nodes[index];
      return node.id === other.id && node.title === other.title && node.path === other.path && node.group === other.group;
    })
    && a.edges.every((edge, index) => {
      const other = b.edges[index];
      return edge.source === other.source && edge.target === other.target && edge.mutual === other.mutual;
    });
}

/** `search` must already be trimmed and lower-cased. */
export function nodeMatches(node: GraphNode, search: string, group: string | null) {
  if (group !== null && node.group !== group) return false;
  return !search
    || node.title.toLocaleLowerCase().includes(search)
    || node.path.toLocaleLowerCase().includes(search)
    || node.group.toLocaleLowerCase().includes(search);
}

/** Best matches first: the title starts with the query, a word starts with it, the title or the path contains it. */
export function findNotes(nodes: readonly GraphNode[], query: string, group: string | null, limit: number) {
  const ranked: Array<{ node: GraphNode; rank: number }> = [];
  for (const node of nodes) {
    if (!nodeMatches(node, query, group)) continue;
    const title = node.title.toLocaleLowerCase();
    const at = title.indexOf(query);
    const rank = at === 0 ? 0 : at > 0 && /[^\p{L}\p{N}]/u.test(title[at - 1]) ? 1 : at > 0 ? 2 : 3;
    ranked.push({ node, rank });
  }
  return ranked
    .sort((a, b) => a.rank - b.rank || a.node.title.length - b.node.title.length || a.node.title.localeCompare(b.node.title))
    .slice(0, limit)
    .map(({ node }) => node);
}
