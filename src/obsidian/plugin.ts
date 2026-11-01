import { moment, Plugin, WorkspaceLeaf } from "obsidian";
import { createTranslator, detectLocale, type Locale, type Translator } from "../i18n";
import { CosmographView, VIEW_TYPE_COSMOGRAPH } from "./CosmographView";
import { CosmographSettingTab, DEFAULT_SETTINGS, type CosmographSettings, type SettingsController } from "./settings";

export default class CosmographPlugin extends Plugin implements SettingsController {
  preferences: CosmographSettings = { ...DEFAULT_SETTINGS };
  locale: Locale = "en";
  t: Translator = createTranslator(this.locale);

  async onload() {
    this.locale = detectLocale(moment.locale());
    this.t = createTranslator(this.locale);
    await this.loadSettings();

    this.registerView(VIEW_TYPE_COSMOGRAPH, (leaf) => new CosmographView(leaf, this));
    this.addRibbonIcon("orbit", this.t("ribbonOpen"), () => void this.activateView());
    this.addCommand({
      id: "open-3d-knowledge-graph",
      name: this.t("commandOpen"),
      callback: () => void this.activateView(),
    });
    this.addCommand({
      id: "refresh-3d-knowledge-graph",
      name: this.t("commandRefresh"),
      checkCallback: (checking) => {
        const view = this.getOpenViews()[0];
        if (!view) return false;
        if (!checking) view.refreshGraph();
        return true;
      },
    });
    this.addSettingTab(new CosmographSettingTab(this.app, this));
  }

  async activateView() {
    let leaf: WorkspaceLeaf;
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_COSMOGRAPH)[0];
    if (existing) {
      leaf = existing;
    } else {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_COSMOGRAPH, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
  }

  async loadSettings() {
    const stored = await this.loadData() as (Partial<CosmographSettings> & { showNodeLabels?: boolean }) | null;
    const { showNodeLabels, ...current } = stored ?? {};
    this.preferences = {
      ...DEFAULT_SETTINGS,
      ...current,
      labelMode: current.labelMode ?? (showNodeLabels === false ? "none" : "important"),
    };
  }

  async saveSettings() {
    await this.saveData(this.preferences);
  }

  applySettingsToViews() {
    this.getOpenViews().forEach((view) => view.applySettings());
  }

  rebuildViews() {
    this.getOpenViews().forEach((view) => {
      view.applySettings();
      view.refreshGraph();
    });
  }

  private getOpenViews() {
    return this.app.workspace.getLeavesOfType(VIEW_TYPE_COSMOGRAPH)
      .map((leaf) => leaf.view)
      .filter((view): view is CosmographView => view instanceof CosmographView);
  }
}
