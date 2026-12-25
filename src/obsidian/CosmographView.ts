import { ItemView, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import interfaceStyles from "./ui.css";
import { SphericalGraph, type LabelMode, type SphereStyle } from "../graph/SphericalGraph";
import { findNotes, sameGraphData } from "../graph/data";
import { glowFactor } from "../graph/performance";
import { buildGraphLookup, type GraphLookup } from "../graph/lookup";
import { formatCount, formatGraphStatus, type Translator } from "../i18n";
import type { GraphData, GraphNode } from "../types";
import { buildVaultGraph } from "./vaultGraph";
import type CosmographPlugin from "./plugin";

export const VIEW_TYPE_COSMOGRAPH = "cosmograph-3d-view";

type Menu = "folders" | "search" | "view";
/** wide: columns on both sides, everything in sight. side: one column on the right. narrow: the column is under the planet. */
type Layout = "wide" | "side" | "narrow";

const MAX_RESULTS = 7;
/** How long the scene waits without input before it hides its button and turns the planet again. */
const SCENE_IDLE_MS = 2500;

function switchMarkup(name: string, label: string, options: Array<[value: string, text: string, hint?: string]>) {
  const buttons = options.map(([value, text, hint]) => (
    `<button type="button" data-${name}="${value}" aria-pressed="false"${hint ? ` aria-label="${hint}"` : ""}>${text}</button>`
  ));
  return `<div class="switch" role="group" aria-label="${label}">${buttons.join("")}</div>`;
}

function viewMarkup(t: Translator) {
  return `
    <main class="app-shell">
      <section class="viewport" aria-label="${t("graphView")}">
        <canvas id="graph-canvas"></canvas>
        <div class="node-tooltip" id="node-tooltip" role="tooltip" hidden></div>
        <div class="empty-state" id="empty-state" hidden>${t("emptyVault")}</div>
      </section>

      <div class="dock" id="dock">
        <aside class="card" id="note-panel" aria-live="polite" hidden>
          <div class="card-head">
            <i class="dot" id="panel-dot"></i>
            <span id="panel-group"></span>
            <button type="button" id="panel-close" data-icon="x" aria-label="${t("close")}"></button>
          </div>
          <h1 id="panel-title"></h1>
          <div class="card-actions">
            <button type="button" class="primary" id="panel-open"></button>
            <button type="button" class="secondary" id="focus-button" aria-pressed="false"></button>
          </div>
          <div class="row" id="focus-controls" hidden>
            <span>${t("steps")}</span>
            ${switchMarkup("focus-depth", t("focusDepth"), [["1", "1", t("focusDepthOne")], ["2", "2", t("focusDepthTwo")], ["3", "3", t("focusDepthThree")]])}
          </div>
        </aside>

        <div class="menu menu--folders" id="folders-menu" role="dialog" aria-label="${t("folders")}" hidden>
          <div class="menu-list" id="group-list"></div>
        </div>
        <div class="menu menu--search" id="search-menu" hidden>
          <div class="menu-list" id="search-results" role="listbox" aria-label="${t("searchNotes")}"></div>
        </div>
        <div class="menu menu--view" id="view-menu" role="dialog" aria-label="${t("view")}" hidden>
          <div class="row"><span>${t("planet")}</span>${switchMarkup("sphere-style", t("sphereStyle"), [["calm", t("calm")], ["radiant", t("radiant")]])}</div>
          <div class="row"><span>${t("labels")}</span>${switchMarkup("label-mode", t("labels"), [["none", t("none")], ["important", t("important")], ["all", t("all")]])}</div>
          <div class="row"><span>${t("folderDepth")}</span>${switchMarkup("group-depth", t("clusterFolderDepth"), [["1", "1", t("folderDepthOne")], ["2", "2", t("folderDepthTwo")], ["3", "3", t("folderDepthThree")]])}</div>
          <label class="row row--glow">
            <span>${t("noteGlow")}</span>
            <output id="note-glow-value" for="note-glow">100%</output>
            <input id="note-glow" type="range" min="0" max="200" step="10" value="100" />
          </label>
          <div class="row"><span>${t("cosmicBackground")}</span><button type="button" class="toggle" id="cosmic-background-toggle" role="switch" aria-checked="false" aria-label="${t("cosmicBackground")}"></button></div>
          <div class="row"><span>${t("scene")}</span><button type="button" class="row-button" id="scene-button">${t("hideInterface")}</button></div>
          <div class="row row--status"><span id="dock-status"></span><button type="button" id="refresh-button" data-icon="refresh-cw" aria-label="${t("refresh")}"></button></div>
        </div>

        <div class="bar" id="bar">
          <button type="button" class="folder-button" id="folders-button" data-menu="folders" aria-expanded="false" aria-controls="folders-menu">
            <i class="dot dot--all" id="folder-dot"></i>
            <span class="folder-button__name" id="folder-name">${t("allNotes")}</span>
            <span data-icon="chevron-up"></span>
          </button>
          <label class="search">
            <span data-icon="search"></span>
            <input id="search-input" type="search" placeholder="${t("searchNote")}" aria-label="${t("searchNote")}" aria-controls="search-results" autocomplete="off" spellcheck="false" />
            <button type="button" id="search-clear" data-icon="x" aria-label="${t("clearSearch")}" hidden></button>
          </label>
          <button type="button" class="bar-icon" id="view-button" data-menu="view" data-icon="sliders-horizontal" aria-label="${t("view")}" title="${t("view")}" aria-expanded="false" aria-controls="view-menu"></button>
          <button type="button" class="bar-icon" id="immersive-toggle" aria-pressed="false"></button>
        </div>
      </div>

      <div class="loading-state" id="loading-state" hidden>
        <div class="loading-orbit" aria-hidden="true"></div>
        <p>${t("buildingGraph")}</p>
      </div>
    </main>
  `;
}

export class CosmographView extends ItemView {
  private graph: SphericalGraph | null = null;
  private shadow: ShadowRoot | null = null;
  private shell: HTMLElement | null = null;
  private currentGraph: GraphData = { nodes: [], edges: [] };
  private currentLookup: GraphLookup = buildGraphLookup(this.currentGraph);
  private currentNode: GraphNode | null = null;
  private refreshTimer: number | null = null;
  private refreshWhenShown = false;
  /** New path of the open note when it was renamed since the last refresh. */
  private renamedNodeId: string | null = null;
  private isImmersive = false;
  private isFocusMode = false;
  private currentFocusDepth = 1;
  private groupFilter: string | null = null;
  private openMenuName: Menu | null = null;
  private layout: Layout = "side";
  /** In the wide layout the settings stay open next to everything else. */
  private isViewOpen = false;
  private results: GraphNode[] = [];
  private resultIndex = 0;
  private layoutObserver: ResizeObserver | null = null;
  private host: HTMLElement | null = null;
  /** Everything that lives only while the scene is open; aborting it removes the listeners. */
  private scene: AbortController | null = null;
  private idleTimer: number | null = null;

  constructor(leaf: WorkspaceLeaf, private readonly plugin: CosmographPlugin) {
    super(leaf);
  }

  getViewType() {
    return VIEW_TYPE_COSMOGRAPH;
  }

  getDisplayText() {
    return "CosmoGraph 3D";
  }

  getIcon() {
    return "orbit";
  }

  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("cosmograph-content");

    // On phones Obsidian opens its drawers on a horizontal swipe, which is how the planet is turned.
    const host = this.contentEl.createDiv({ cls: "cosmograph-host", attr: { "data-ignore-swipe": "true" } });
    this.host = host;
    this.shadow = host.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(interfaceStyles);
    this.shadow.adoptedStyleSheets = [sheet];
    const mount = createDiv();
    mount.id = "app";
    const parsedMarkup = new DOMParser().parseFromString(viewMarkup(this.plugin.t), "text/html");
    const shell = parsedMarkup.body.firstElementChild;
    if (!shell) throw new Error("CosmoGraph UI markup could not be created.");
    mount.append(shell);
    this.shadow.append(mount);
    this.shell = this.find<HTMLElement>(".app-shell");

    const canvas = this.find<HTMLCanvasElement>("#graph-canvas");
    try {
      this.graph = new SphericalGraph(canvas);
      this.graph.setLocale(this.plugin.locale);
    } catch (error) {
      this.find<HTMLElement>("#empty-state").textContent = error instanceof Error
        ? this.plugin.t("webglError", { message: error.message })
        : this.plugin.t("webglUnavailable");
      this.find<HTMLElement>("#empty-state").hidden = false;
      return;
    }

    this.bindInterface();
    this.layoutObserver = new ResizeObserver(() => this.updateLayout());
    // In full screen the host is larger than the pane it belongs to.
    this.layoutObserver.observe(host);
    // A panel that opens or closes changes the height of the column.
    this.layoutObserver.observe(this.find<HTMLElement>("#dock"));
    this.graph.setHandlers(
      (node) => this.showNode(node),
      (node, x, y) => this.showTooltip(node, x, y),
      () => {
        this.updateLayout();
        if (this.refreshWhenShown) this.refreshGraph(false);
      },
    );
    this.applySettings();
    this.refreshGraph();

    this.registerEvent(this.app.vault.on("create", () => this.scheduleRefresh()));
    this.registerEvent(this.app.vault.on("delete", () => this.scheduleRefresh()));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      if (oldPath === (this.renamedNodeId ?? this.currentNode?.id)) this.renamedNodeId = file.path;
      this.scheduleRefresh();
    }));
    this.registerEvent(this.app.metadataCache.on("resolved", () => this.scheduleRefresh()));
    this.registerEvent(this.app.metadataCache.on("changed", () => this.scheduleRefresh()));
  }

  async onClose() {
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
    this.closeScene();
    this.layoutObserver?.disconnect();
    this.layoutObserver = null;
    this.graph?.destroy();
    this.graph = null;
    this.shadow = null;
    this.shell = null;
    this.host = null;
    this.contentEl.removeClass("cosmograph-content");
    this.contentEl.empty();
  }

  applySettings() {
    this.setSphereStyle(this.plugin.preferences.sphereStyle, false);
    this.setCosmicBackground(this.plugin.preferences.cosmicBackground, false);
    this.setNoteGlow(this.plugin.preferences.noteGlow);
    this.setLabelMode(this.plugin.preferences.labelMode, false);
    this.setGroupDepth(this.plugin.preferences.groupDepth, false);
  }

  /** Background refreshes keep the scene on screen, so they skip the loading overlay. */
  refreshGraph(showLoading = true) {
    if (!this.graph) return;
    // Nobody sees a background tab: rebuild once when it is shown, not on every edit.
    this.refreshWhenShown = !this.graph.isVisible();
    if (this.refreshWhenShown) return;
    const loadingState = this.find<HTMLElement>("#loading-state");
    loadingState.hidden = !showLoading;
    window.requestAnimationFrame(() => {
      const graph = this.graph;
      if (!graph) return;
      try {
        const nextGraph = buildVaultGraph(this.app, this.plugin.preferences.groupDepth);
        const isFirstLoad = this.currentGraph.nodes.length === 0;
        // Only the text of a note changed: the scene is up to date.
        if (!isFirstLoad && sameGraphData(this.currentGraph, nextGraph)) return;
        this.currentGraph = nextGraph;
        this.currentLookup = buildGraphLookup(this.currentGraph);
        const previousId = this.currentNode?.id;
        if (previousId && this.renamedNodeId) graph.renameNode(previousId, this.renamedNodeId);
        const currentId = this.renamedNodeId ?? previousId;
        graph.setData(this.currentGraph);
        this.renderGroupList();
        const status = formatGraphStatus(
          this.plugin.locale,
          this.currentGraph.nodes.length,
          this.currentGraph.edges.length,
        );
        this.find<HTMLElement>("#dock-status").textContent = status;
        this.find<HTMLElement>("#empty-state").hidden = this.currentGraph.nodes.length > 0;
        if (!isFirstLoad) this.restoreNode(currentId ? graph.getNode(currentId) : null);
      } finally {
        loadingState.hidden = true;
      }
    });
  }

  private scheduleRefresh() {
    if (!this.plugin.preferences.refreshAutomatically) return;
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = null;
      this.refreshGraph(false);
    }, 450);
  }

  /** Shows fresh details of the open note without moving the camera. */
  private restoreNode(node: GraphNode | null) {
    if (!node) {
      this.showNode(null);
      return;
    }
    this.renderNodePanel(node);
  }

  private bindInterface() {
    this.findAll<HTMLElement>("[data-icon]").forEach((element) => setIcon(element, element.dataset.icon!));
    const searchInput = this.find<HTMLInputElement>("#search-input");
    const noteGlow = this.find<HTMLInputElement>("#note-glow");

    this.findAll<HTMLButtonElement>("[data-menu]").forEach((button) => button.addEventListener("click", () => {
      const menu = button.dataset.menu as Menu;
      if (this.layout === "wide" && menu === "view") {
        this.isViewOpen = !this.isViewOpen;
        this.showPanels();
      } else {
        this.openMenu(this.openMenuName === menu ? null : menu);
      }
    }));

    searchInput.addEventListener("focus", () => {
      this.find<HTMLElement>("#bar").classList.add("is-searching");
      this.search(searchInput.value);
    });
    searchInput.addEventListener("blur", () => this.updateSearchState());
    searchInput.addEventListener("input", () => this.search(searchInput.value));
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        this.markResult(this.resultIndex + (event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Enter" && this.results[this.resultIndex]) {
        event.preventDefault();
        this.chooseResult(this.results[this.resultIndex]);
      }
    });
    this.find<HTMLButtonElement>("#search-clear").addEventListener("click", (event) => {
      event.preventDefault();
      this.clearSearch();
    });

    this.find<HTMLButtonElement>("#panel-close").addEventListener("click", () => {
      this.graph?.clearFocus(true);
      this.showNode(null);
    });
    this.find<HTMLButtonElement>("#panel-open").addEventListener("click", () => {
      const node = this.currentNode;
      if (node?.kind === "cluster") this.chooseGroup(this.groupFilter === node.group ? null : node.group);
      else void this.openCurrentNote();
    });
    this.find<HTMLButtonElement>("#focus-button").addEventListener("click", () => this.setFocusMode(!this.isFocusMode));
    this.findAll<HTMLButtonElement>("[data-focus-depth]").forEach((button) => button.addEventListener("click", () => {
      this.setFocusDepth(Number(button.dataset.focusDepth));
    }));

    this.findAll<HTMLButtonElement>("[data-sphere-style]").forEach((button) => button.addEventListener("click", () => {
      this.setSphereStyle(button.dataset.sphereStyle as SphereStyle, true);
    }));
    this.findAll<HTMLButtonElement>("[data-label-mode]").forEach((button) => button.addEventListener("click", () => {
      this.setLabelMode(button.dataset.labelMode as LabelMode, true);
    }));
    this.findAll<HTMLButtonElement>("[data-group-depth]").forEach((button) => button.addEventListener("click", () => {
      this.setGroupDepth(Number(button.dataset.groupDepth), true);
    }));
    noteGlow.addEventListener("input", () => this.setNoteGlow(noteGlow.valueAsNumber));
    noteGlow.addEventListener("change", () => {
      this.plugin.preferences.noteGlow = noteGlow.valueAsNumber;
      void this.plugin.saveSettings();
    });
    this.find<HTMLButtonElement>("#cosmic-background-toggle").addEventListener("click", () => {
      this.setCosmicBackground(!this.plugin.preferences.cosmicBackground, true);
    });
    this.find<HTMLButtonElement>("#refresh-button").addEventListener("click", () => {
      this.openMenu(null);
      this.refreshGraph();
    });
    this.find<HTMLButtonElement>("#immersive-toggle").addEventListener("click", () => this.setImmersive(!this.isImmersive));
    this.find<HTMLButtonElement>("#scene-button").addEventListener("click", () => {
      this.setImmersive(true);
      this.find<HTMLButtonElement>("#immersive-toggle").focus();
    });
    this.setImmersive(false);

    this.shadow?.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Node && !this.find<HTMLElement>("#dock").contains(event.target)) this.openMenu(null);
    });
    this.shadow?.addEventListener("keydown", (event) => {
      const keyboardEvent = event as KeyboardEvent;
      if (keyboardEvent.key === "Escape") this.stepBack();
      if ((keyboardEvent.metaKey || keyboardEvent.ctrlKey) && keyboardEvent.key.toLowerCase() === "f") {
        keyboardEvent.preventDefault();
        searchInput.focus();
      }
    });
  }

  /** Escape closes one thing at a time, from the topmost. */
  private stepBack() {
    const searchInput = this.find<HTMLInputElement>("#search-input");
    if (this.isImmersive) {
      this.setImmersive(false);
    } else if (searchInput.value || this.openMenuName === "search") {
      this.clearSearch();
    } else if (this.openMenuName) {
      const button = this.shadow?.querySelector<HTMLButtonElement>(`[data-menu="${this.openMenuName}"]`);
      this.openMenu(null);
      button?.focus();
    } else if (this.layout === "wide" && this.isViewOpen) {
      this.isViewOpen = false;
      this.showPanels();
    } else if (this.isFocusMode) {
      this.setFocusMode(false);
    } else if (this.currentNode) {
      this.graph?.clearFocus(true);
      this.showNode(null);
    }
  }

  private openMenu(name: Menu | null) {
    this.openMenuName = name;
    this.showPanels();
    if (name === "folders") this.shadow?.querySelector("#group-list .is-active")?.scrollIntoView({ block: "nearest" });
  }

  private showPanels() {
    const isWide = this.layout === "wide";
    const visible: Record<Menu, boolean> = {
      folders: isWide ? this.openMenuName !== "search" : this.openMenuName === "folders",
      search: this.openMenuName === "search",
      view: isWide ? this.isViewOpen : this.openMenuName === "view",
    };
    (["folders", "search", "view"] as const).forEach((menu) => {
      this.find<HTMLElement>(`#${menu}-menu`).hidden = !visible[menu];
    });
    this.findAll<HTMLButtonElement>("[data-menu]").forEach((button) => {
      button.setAttribute("aria-expanded", String(visible[button.dataset.menu as Menu]));
    });
    this.shell?.classList.toggle("has-menu", !isWide && this.openMenuName !== null);
    this.frameSphere();
  }

  private updateLayout() {
    if (!this.shell) return;
    const { width, height, bottom } = this.shell.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    // The mobile app floats its toolbar over the view.
    const toolbar = this.contentEl.ownerDocument.querySelector(".mobile-navbar")?.getBoundingClientRect();
    const covered = !this.isImmersive && toolbar && toolbar.height > 0 ? Math.max(0, bottom - toolbar.top) : 0;
    this.shell.style.setProperty("--nav", `${Math.round(Math.min(covered, height / 3))}px`);
    this.shell.style.setProperty("--room", `${Math.round(height - covered)}px`);

    const layout: Layout = width < 860 ? "narrow" : width < 1120 || height < 560 ? "side" : "wide";
    if (layout !== this.layout || !this.shell.dataset.layout) {
      this.layout = layout;
      this.shell.dataset.layout = layout;
      this.openMenuName = null;
      this.showPanels();
    }
    this.frameSphere();
  }

  /** Gives the planet the area that the panels leave free, so nothing covers it. */
  private frameSphere() {
    if (!this.shell || !this.graph) return;
    const { width, height, top, left } = this.shell.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    const dock = this.find<HTMLElement>("#dock").getBoundingClientRect();
    // Offsets, unlike client rectangles, do not depend on the animation of a panel that is sliding in.
    const span = (selector: string) => {
      const element = this.find<HTMLElement>(selector);
      const start = dock.left - left + element.offsetLeft;
      return element.offsetWidth === 0 ? null : { start, end: start + element.offsetWidth };
    };
    if (this.isImmersive) {
      this.graph.setFreeArea({ x: 0, y: 0, width, height }, 1.15);
      return;
    }
    if (this.layout === "narrow") {
      this.graph.setFreeArea({ x: 0, y: 0, width, height: Math.max(120, dock.top - top) }, 1.1);
      return;
    }

    const start = this.layout === "wide" ? (span("#folders-menu") ?? span("#search-menu"))?.end ?? 0 : 0;
    const panels = this.layout === "wide" ? ["#view-menu", "#note-panel"] : ["#view-menu", "#folders-menu", "#search-menu", "#note-panel"];
    const panelEdges = panels.map((panel) => span(panel)?.start).filter((edge) => edge !== undefined);
    if (panelEdges.length > 0) {
      const end = Math.min(...panelEdges);
      this.graph.setFreeArea({ x: start, y: 0, width: end - start, height }, 1.3);
    } else {
      // In the middle of the view while there is enough room for that next to the folders.
      const end = width - 2 * start > height * 0.9 ? width - start : width;
      this.graph.setFreeArea({ x: start, y: 0, width: end - start, height }, 1);
    }
  }

  private menuItem(name: string, note: string, dotColor: string | null) {
    const button = createEl("button", { cls: "menu-item", attr: { type: "button" } });
    const dot = button.createEl("i", { cls: dotColor === null ? "dot dot--all" : "dot" });
    if (dotColor !== null) dot.style.setProperty("--dot", dotColor);
    button.createSpan({ cls: "menu-item__name", text: name });
    button.createSpan({ cls: "menu-item__note", text: note });
    return button;
  }

  private renderGroupList() {
    const groupList = this.find<HTMLElement>("#group-list");
    const { nodesByGroup } = this.currentLookup;
    if (this.groupFilter !== null && !nodesByGroup.has(this.groupFilter)) this.setGroupFilter(null);
    const items: Array<[string, string | null, number]> = [[this.plugin.t("allNotes"), null, this.currentGraph.nodes.length]];
    [...nodesByGroup]
      .sort(([, notesA], [, notesB]) => notesB.length - notesA.length)
      .forEach(([group, notes]) => items.push([group, group, notes.length]));

    const { scrollTop } = groupList;
    groupList.replaceChildren(...items.map(([label, group, count]) => {
      const button = this.menuItem(label, String(count), group === null ? null : this.graph?.getGroupColor(group) ?? null);
      const active = group === this.groupFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      button.addEventListener("click", () => {
        this.chooseGroup(group);
        this.openMenu(null);
      });
      return button;
    }));
    groupList.scrollTop = scrollTop;
  }

  private chooseGroup(group: string | null) {
    this.setGroupFilter(group);
    if (group !== null) this.graph?.showGroup(group);
  }

  private setGroupFilter(group: string | null) {
    this.groupFilter = group;
    this.graph?.setGroupFilter(group);
    const dot = this.find<HTMLElement>("#folder-dot");
    dot.classList.toggle("dot--all", group === null);
    dot.style.setProperty("--dot", group === null ? "transparent" : this.graph?.getGroupColor(group) ?? "");
    this.find<HTMLElement>("#folder-name").textContent = group ?? this.plugin.t("allNotes");
    if (this.currentGraph.nodes.length > 0 && (group === null || this.currentLookup.nodesByGroup.has(group))) this.renderGroupList();
    if (this.currentNode?.kind === "cluster") this.renderNodePanel(this.currentNode);
  }

  private search(value: string) {
    this.graph?.setSearch(value);
    const query = value.trim().toLocaleLowerCase();
    this.results = query ? findNotes(this.currentGraph.nodes, query, this.groupFilter, MAX_RESULTS) : [];
    this.updateSearchState();
    this.openMenu(query ? "search" : null);
    const list = this.find<HTMLElement>("#search-results");
    if (query && this.results.length === 0) {
      list.replaceChildren(createEl("p", { cls: "menu-empty", text: this.plugin.t("nothingFound") }));
      return;
    }
    list.replaceChildren(...this.results.map((node) => {
      const item = this.menuItem(node.title, node.group, this.graph?.getGroupColor(node.group) ?? null);
      item.setAttribute("role", "option");
      item.addEventListener("click", () => this.chooseResult(node));
      return item;
    }));
    this.markResult(0);
  }

  private markResult(index: number) {
    const items = this.findAll<HTMLElement>("#search-results .menu-item");
    if (items.length === 0) return;
    this.resultIndex = (index + items.length) % items.length;
    items.forEach((item, itemIndex) => {
      item.classList.toggle("is-current", itemIndex === this.resultIndex);
      item.setAttribute("aria-selected", String(itemIndex === this.resultIndex));
    });
  }

  private chooseResult(node: GraphNode) {
    this.clearSearch();
    this.showNode(node, true);
  }

  private clearSearch() {
    const searchInput = this.find<HTMLInputElement>("#search-input");
    searchInput.value = "";
    this.results = [];
    this.graph?.setSearch("");
    searchInput.blur();
    this.openMenu(null);
    this.updateSearchState();
  }

  private updateSearchState() {
    const searchInput = this.find<HTMLInputElement>("#search-input");
    const active = searchInput.value.length > 0;
    this.find<HTMLButtonElement>("#search-clear").hidden = !active;
    this.find<HTMLElement>("#bar").classList.toggle("is-searching", active || this.shadow?.activeElement === searchInput);
  }

  private showNode(node: GraphNode | null, focusCamera = false) {
    if (!node) {
      this.currentNode = null;
      this.renamedNodeId = null;
      if (this.isFocusMode) this.setFocusMode(false);
      this.find<HTMLElement>("#note-panel").hidden = true;
      this.frameSphere();
      return;
    }
    this.renderNodePanel(node);
    this.frameSphere();
    if (this.isFocusMode) this.setFocusMode(true);
    else if (focusCamera) this.graph?.focusNode(node.id);
  }

  private renderNodePanel(node: GraphNode) {
    const { t, locale } = this.plugin;
    const isCluster = node.kind === "cluster";
    const links = this.currentLookup.adjacency.get(node.id)?.size ?? 0;
    this.currentNode = node;
    this.renamedNodeId = null;
    this.find<HTMLElement>("#panel-dot").style.setProperty("--dot", this.graph?.getGroupColor(node.group) ?? "");
    this.find<HTMLElement>("#panel-group").textContent = isCluster ? formatCount(locale, node.noteCount ?? 0, "note") : node.group;
    this.find<HTMLElement>("#panel-title").textContent = isCluster ? node.group : node.title;
    this.find<HTMLElement>("#panel-title").title = node.kind === "cluster" ? node.group : node.path;
    this.find<HTMLButtonElement>("#panel-open").textContent = !isCluster
      ? t("open")
      : this.groupFilter === node.group ? t("allNotes") : t("onlyFolder");
    const focusButton = this.find<HTMLButtonElement>("#focus-button");
    focusButton.hidden = isCluster;
    focusButton.disabled = links === 0 && !this.isFocusMode;
    focusButton.textContent = links === 0 ? t("noLinks") : formatCount(locale, links, "link");
    this.find<HTMLElement>("#note-panel").hidden = false;
  }

  private setFocusDepth(depth: number) {
    this.currentFocusDepth = Math.min(3, Math.max(1, Math.trunc(depth) || 1));
    this.markSwitch("focus-depth", String(this.currentFocusDepth));
    if (this.isFocusMode) this.setFocusMode(true);
  }

  private setFocusMode(active: boolean) {
    const node = this.currentNode;
    this.isFocusMode = active && node !== null;
    if (this.isFocusMode && node) this.graph?.setFocus(node.id, this.currentFocusDepth);
    else this.graph?.clearFocus();
    const button = this.find<HTMLButtonElement>("#focus-button");
    button.classList.toggle("is-active", this.isFocusMode);
    button.setAttribute("aria-pressed", String(this.isFocusMode));
    this.find<HTMLElement>("#focus-controls").hidden = !this.isFocusMode;
    this.markSwitch("focus-depth", String(this.currentFocusDepth));
  }

  private showTooltip(node: GraphNode | null, x: number, y: number) {
    const tooltip = this.find<HTMLElement>("#node-tooltip");
    if (!node || this.isImmersive) {
      tooltip.hidden = true;
      return;
    }
    tooltip.textContent = node.title;
    tooltip.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0)`;
    tooltip.hidden = false;
  }

  private async openCurrentNote() {
    if (this.currentNode) await this.openNote(this.currentNode);
  }

  private async openNote(node: GraphNode) {
    if (node.kind === "cluster") return;
    const file = this.app.vault.getAbstractFileByPath(node.path);
    if (!(file instanceof TFile)) return;
    const leaf = this.app.workspace.getLeaf(this.plugin.preferences.openNotesInNewTab ? "tab" : false);
    await leaf.openFile(file);
  }

  private markSwitch(name: string, value: string) {
    this.findAll<HTMLButtonElement>(`[data-${name}]`).forEach((button) => {
      const active = button.getAttribute(`data-${name}`) === value;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  private setSphereStyle(style: SphereStyle, persist: boolean) {
    this.graph?.setSphereStyle(style);
    this.markSwitch("sphere-style", style);
    // The two styles use different folder colors.
    if (this.currentGraph.nodes.length > 0) this.setGroupFilter(this.groupFilter);
    if (this.currentNode) this.renderNodePanel(this.currentNode);
    if (persist) {
      this.plugin.preferences.sphereStyle = style;
      void this.plugin.saveSettings();
    }
  }

  private setNoteGlow(percent: number) {
    const value = Math.round(glowFactor(percent) * 100);
    this.graph?.setNoteGlow(value);
    this.find<HTMLInputElement>("#note-glow").value = String(value);
    this.find<HTMLOutputElement>("#note-glow-value").textContent = `${value}%`;
  }

  private setCosmicBackground(enabled: boolean, persist: boolean) {
    this.graph?.setCosmicBackground(enabled);
    const toggle = this.find<HTMLButtonElement>("#cosmic-background-toggle");
    toggle.classList.toggle("is-active", enabled);
    toggle.setAttribute("aria-checked", String(enabled));
    if (persist) {
      this.plugin.preferences.cosmicBackground = enabled;
      void this.plugin.saveSettings();
    }
  }

  private setLabelMode(mode: LabelMode, persist: boolean) {
    this.graph?.setLabelMode(mode);
    this.markSwitch("label-mode", mode);
    if (persist) {
      this.plugin.preferences.labelMode = mode;
      void this.plugin.saveSettings();
    }
  }

  private setGroupDepth(depth: number, persist: boolean) {
    const normalizedDepth = Math.min(3, Math.max(1, Math.trunc(depth) || 1));
    this.markSwitch("group-depth", String(normalizedDepth));
    if (persist && this.plugin.preferences.groupDepth !== normalizedDepth) {
      this.plugin.preferences.groupDepth = normalizedDepth;
      void this.plugin.saveSettings();
      this.refreshGraph(false);
    }
  }

  private setImmersive(next: boolean) {
    const changed = next !== this.isImmersive;
    this.isImmersive = next;
    this.shell?.classList.toggle("is-immersive", next);
    const button = this.find<HTMLButtonElement>("#immersive-toggle");
    setIcon(button, next ? "minimize-2" : "maximize-2");
    button.setAttribute("aria-pressed", String(next));
    button.setAttribute("aria-label", this.plugin.t(next ? "showInterface" : "hideInterface"));
    button.title = this.plugin.t(next ? "showInterface" : "hideInterface");
    if (next) {
      this.find<HTMLElement>("#node-tooltip").hidden = true;
      this.openMenu(null);
    }
    if (changed && next) this.openScene();
    else if (changed) this.closeScene();
    this.updateLayout();
  }

  /** The planet alone on the whole screen, turning slowly until it is touched. */
  private openScene() {
    const { host, graph, shell } = this;
    if (!host || !graph || !shell) return;
    const scene = new AbortController();
    const { signal } = scene;
    this.scene = scene;
    const page = host.ownerDocument;
    const firstNote = this.currentNode?.id;
    const wasTurning = graph.setAutoRotate(true);

    let lastX = Number.NaN;
    let lastY = Number.NaN;
    const wake = () => {
      shell.classList.remove("is-idle");
      if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
      this.idleTimer = window.setTimeout(() => {
        shell.classList.add("is-idle");
        // A note chosen in the scene stays in front.
        if (!this.currentNode || this.currentNode.id === firstNote) graph.setAutoRotate(true);
      }, SCENE_IDLE_MS);
    };
    page.addEventListener("pointermove", (event) => {
      // The browser also reports a move when the page changes under a still pointer.
      if (event.clientX === lastX && event.clientY === lastY) return;
      lastX = event.clientX;
      lastY = event.clientY;
      wake();
    }, { signal });
    (["pointerdown", "wheel", "keydown"] as const).forEach((name) => page.addEventListener(name, wake, { signal, passive: true }));
    wake();

    // Obsidian draws its dialogs and other tabs under a full screen planet, so they end the scene.
    const dialogs = new MutationObserver(() => {
      if (page.body.querySelector(":scope > .modal-container")) this.setImmersive(false);
    });
    dialogs.observe(page.body, { childList: true });
    const leafChange = this.app.workspace.on("active-leaf-change", (leaf) => {
      if (leaf !== this.leaf) this.setImmersive(false);
    });
    // Esc in full screen is handled by the system and is only seen as this event.
    host.addEventListener("fullscreenchange", () => {
      if (page.fullscreenElement !== host) this.setImmersive(false);
    }, { signal });

    signal.addEventListener("abort", () => {
      dialogs.disconnect();
      this.app.workspace.offref(leafChange);
      if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
      shell.classList.remove("is-idle");
      page.body.classList.remove("cosmograph-scene");
      if (page.fullscreenElement === host) void page.exitFullscreen();
      graph.setAutoRotate(wasTurning);
      // The planet has turned away from the open note.
      if (this.currentNode) graph.focusNode(this.currentNode.id);
    }, { once: true });

    void this.fillScreen(host, signal);
  }

  private closeScene() {
    this.scene?.abort();
    this.scene = null;
  }

  private async fillScreen(host: HTMLElement, signal: AbortSignal) {
    const page = host.ownerDocument;
    try {
      if (!page.fullscreenEnabled) throw new Error("No full screen here");
      await host.requestFullscreen({ navigationUI: "hide" });
      if (signal.aborted && page.fullscreenElement === host) await page.exitFullscreen();
    } catch {
      // Phones do not give the screen to a page: hide the bars of Obsidian instead.
      if (!signal.aborted) page.body.classList.add("cosmograph-scene");
    }
  }

  private find<T extends Element>(selector: string) {
    const element = this.shadow?.querySelector<T>(selector);
    if (!element) throw new Error(`CosmoGraph UI element is missing: ${selector}`);
    return element;
  }

  private findAll<T extends Element>(selector: string) {
    return [...(this.shadow?.querySelectorAll<T>(selector) ?? [])];
  }
}
