import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import type { LabelMode, SphereStyle } from "../graph/SphericalGraph";
import type { Translator } from "../i18n";

export type CosmographSettings = {
  sphereStyle: SphereStyle;
  cosmicBackground: boolean;
  /** Glow around notes in percent, 100 is the original look. */
  noteGlow: number;
  labelMode: LabelMode;
  groupDepth: number;
  openNotesInNewTab: boolean;
  refreshAutomatically: boolean;
};

export const DEFAULT_SETTINGS: CosmographSettings = {
  sphereStyle: "radiant",
  cosmicBackground: false,
  noteGlow: 100,
  labelMode: "important",
  groupDepth: 1,
  openNotesInNewTab: true,
  refreshAutomatically: true,
};

export type SettingsController = Plugin & {
  preferences: CosmographSettings;
  t: Translator;
  saveSettings(): Promise<void>;
  applySettingsToViews(): void;
  rebuildViews(): void;
};

export class CosmographSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly controller: SettingsController) {
    super(app, controller);
  }

  display() {
    const { containerEl } = this;
    const { t } = this.controller;
    containerEl.empty();

    new Setting(containerEl)
      .setName(t("settingsSphereStyle"))
      .setDesc(t("settingsSphereStyleDescription"))
      .addDropdown((dropdown) => dropdown
        .addOption("radiant", t("radiant"))
        .addOption("calm", t("calm"))
        .setValue(this.controller.preferences.sphereStyle)
        .onChange(async (value) => {
          this.controller.preferences.sphereStyle = value as SphereStyle;
          await this.controller.saveSettings();
          this.controller.applySettingsToViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsCosmicBackground"))
      .setDesc(t("settingsCosmicBackgroundDescription"))
      .addToggle((toggle) => toggle
        .setValue(this.controller.preferences.cosmicBackground)
        .onChange(async (value) => {
          this.controller.preferences.cosmicBackground = value;
          await this.controller.saveSettings();
          this.controller.applySettingsToViews();
        }));

    new Setting(containerEl)
      .setName(t("noteGlow"))
      .setDesc(t("settingsNoteGlowDescription"))
      .addSlider((slider) => slider
        .setLimits(0, 200, 10)
        .setValue(this.controller.preferences.noteGlow)
        .setDynamicTooltip()
        .onChange(async (value) => {
          this.controller.preferences.noteGlow = value;
          await this.controller.saveSettings();
          this.controller.applySettingsToViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsNodeLabels"))
      .setDesc(t("settingsNodeLabelsDescription"))
      .addDropdown((dropdown) => dropdown
        .addOption("none", t("none"))
        .addOption("important", t("important"))
        .addOption("all", t("all"))
        .setValue(this.controller.preferences.labelMode)
        .onChange(async (value) => {
          this.controller.preferences.labelMode = value as LabelMode;
          await this.controller.saveSettings();
          this.controller.applySettingsToViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsClusterDepth"))
      .setDesc(t("settingsClusterDepthDescription"))
      .addDropdown((dropdown) => dropdown
        .addOption("1", t("depthTopLevel"))
        .addOption("2", t("depthSubfolder"))
        .addOption("3", t("depthSubSubfolder"))
        .setValue(String(this.controller.preferences.groupDepth))
        .onChange(async (value) => {
          this.controller.preferences.groupDepth = Number(value);
          await this.controller.saveSettings();
          this.controller.rebuildViews();
        }));

    new Setting(containerEl)
      .setName(t("settingsOpenNewTab"))
      .setDesc(t("settingsOpenNewTabDescription"))
      .addToggle((toggle) => toggle
        .setValue(this.controller.preferences.openNotesInNewTab)
        .onChange(async (value) => {
          this.controller.preferences.openNotesInNewTab = value;
          await this.controller.saveSettings();
        }));

    new Setting(containerEl)
      .setName(t("settingsRefreshAutomatically"))
      .setDesc(t("settingsRefreshAutomaticallyDescription"))
      .addToggle((toggle) => toggle
        .setValue(this.controller.preferences.refreshAutomatically)
        .onChange(async (value) => {
          this.controller.preferences.refreshAutomatically = value;
          await this.controller.saveSettings();
        }));
  }
}
