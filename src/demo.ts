import { SphericalGraph } from "./graph/SphericalGraph";
import { buildGraphLookup } from "./graph/lookup";
import { demoVault } from "./data/demoVault";
import type { GraphNode } from "./types";

const canvas = document.querySelector("canvas")!;
const statusLine = document.querySelector<HTMLElement>("#status")!;
const links = document.querySelector<HTMLElement>("#links")!;
const rotate = document.querySelector<HTMLButtonElement>("#rotate")!;
const lookup = buildGraphLookup(demoVault);

function start(graph: SphericalGraph) {
  graph.setLocale("en");
  graph.setCosmicBackground(true);
  graph.setData(demoVault);
  let rotating = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function setRotation(enabled: boolean) {
    rotating = enabled;
    graph.setAutoRotate(enabled);
    rotate.textContent = enabled ? "Pause rotation" : "Resume rotation";
  }
  rotate.hidden = reduced.matches;
  rotate.onclick = () => setRotation(!rotating);
  canvas.addEventListener("pointerdown", () => setRotation(false));
  canvas.addEventListener("wheel", () => setRotation(false), { passive: true });

  const suggestions = ["Planet of Notes", "Garden of Notes", "Constellations"];
  function show(node: GraphNode | null) {
    const folder = node?.kind === "cluster";
    statusLine.textContent = node
      ? node.title + (folder ? " · Notes in this folder" : " · Linked notes")
      : "Sample vault · Drag to spin or pick a note";
    const ids = !node ? suggestions : folder
      ? (lookup.nodesByGroup.get(node.group) ?? []).map(item => item.id)
      : Array.from(lookup.adjacency.get(node.id) ?? []);
    if (!ids.length) statusLine.textContent = node?.title + " · No links";
    links.replaceChildren();
    for (const id of ids.slice(0, 3)) {
      const button = document.createElement("button");
      button.textContent = id;
      button.onclick = () => {
        setRotation(false);
        graph.focusNode(id);
        show(lookup.nodesById.get(id)!);
      };
      links.append(button);
    }
    if (node) {
      const reset = document.createElement("button");
      reset.className = "reset";
      reset.textContent = "Reset";
      reset.onclick = () => {
        graph.clearFocus(true);
        show(null);
      };
      links.append(reset);
    }
  }
  graph.setHandlers(show, () => undefined);
  show(null);
  const header = document.querySelector("header")!;
  const footer = document.querySelector("footer")!;
  const resize = new ResizeObserver(() => {
    const y = header.offsetHeight;
    const margin = canvas.clientWidth < 600 ? 18 : 0;
    graph.setFreeArea({ x: margin, y, width: canvas.clientWidth - 2 * margin,
      height: Math.max(100, canvas.clientHeight - y - footer.offsetHeight) }, 1.5);
  });
  for (const element of [header, footer, canvas]) resize.observe(element);
}

try {
  start(new SphericalGraph(canvas));
} catch (error) {
  console.error(error);
  statusLine.textContent = "This demo needs WebGL 2. Try a browser with hardware acceleration.";
}
