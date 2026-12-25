export type Locale = "en" | "ru";

const en = {
  sceneSettings: "Scene settings",
  controls: "Controls",
  nodeLabels: "Node labels",
  nodeLabelsDescription: "Choose which names to show",
  labelMode: "Node label mode",
  none: "None",
  important: "Important",
  all: "All",
  clusterDepth: "Cluster depth",
  clusterDepthDescription: "Choose how deeply folders are split",
  clusterFolderDepth: "Cluster folder depth",
  folderDepthOne: "One folder level",
  folderDepthTwo: "Two folder levels",
  folderDepthThree: "Three folder levels",
  noteGlow: "Note glow",
  noteGlowDescription: "Brightness of the dots",
  settingsNoteGlowDescription: "Brightness of the glow around notes and folders. 100% is the default look, 0% leaves plain dots.",
  cosmicBackground: "Cosmic background",
  cosmicBackgroundDescription: "Nebulae and distant galaxies",
  enable: "Enable",
  disable: "Disable",
  scene: "Scene",
  hideInterface: "Hide interface",
  showInterface: "Show interface",
  refresh: "Refresh",
  refreshDescription: "Rebuild the graph from your vault",
  run: "Run",
  tagline: "your vault, as a planet.",
  vaultSections: "Vault sections",
  searchNote: "Search for a note",
  searchNotes: "Search notes",
  graphView: "3D note graph",
  emptyVault: "This vault does not contain any Markdown notes yet.",
  close: "Close",
  openNote: "Open note",
  neighborhood: "Neighborhood",
  nearestLinks: "Nearest note connections",
  focusDepth: "Connection depth in focus mode",
  focusDepthOne: "One connection step",
  focusDepthTwo: "Two connection steps",
  focusDepthThree: "Three connection steps",
  incomingLinks: "Incoming links",
  outgoingLinks: "Outgoing links",
  relatedNotes: "Related notes",
  displayMode: "Display mode",
  sphereStyle: "Sphere style",
  calm: "Calm",
  radiant: "Radiant",
  focus: "Focus",
  exit: "Exit",
  loading: "Loading",
  buildingGraph: "Building your knowledge map",
  webglError: "Could not start WebGL: {message}",
  webglUnavailable: "Could not start WebGL.",
  allNotes: "All notes",
  cluster: "Cluster",
  notes: "Notes",
  links: "Links",
  showOnSphere: "Show on sphere",
  ribbonOpen: "Open CosmoGraph 3D",
  commandOpen: "Open 3D knowledge graph",
  commandRefresh: "Refresh 3D knowledge graph",
  settingsSphereStyle: "Sphere style",
  settingsSphereStyleDescription: "Choose the default visual palette for the knowledge planet.",
  settingsCosmicBackground: "Cosmic background",
  settingsCosmicBackgroundDescription: "Add procedural nebulae, distant galaxies, and a richer star field behind the knowledge planet.",
  settingsNodeLabels: "Node labels",
  settingsNodeLabelsDescription: "Choose whether to hide labels, show important nodes, or show every node.",
  settingsClusterDepth: "Cluster folder depth",
  settingsClusterDepthDescription: "Choose how many folder levels define a cluster. Depth 1 keeps each top-level folder together; depth 2 splits it into subfolder clusters.",
  depthTopLevel: "1 - top-level folder",
  depthSubfolder: "2 - subfolder",
  depthSubSubfolder: "3 - sub-subfolder",
  settingsOpenNewTab: "Open notes in a new tab",
  settingsOpenNewTabDescription: "Keep CosmoGraph visible when opening a note from the details panel.",
  settingsRefreshAutomatically: "Refresh automatically",
  settingsRefreshAutomaticallyDescription: "Rebuild the graph when notes or resolved links change.",
} as const;

export type TranslationKey = keyof typeof en;
type TranslationVariables = Record<string, string | number>;

const ru: Record<TranslationKey, string> = {
  sceneSettings: "Настройки сцены",
  controls: "Управление",
  nodeLabels: "Подписи узлов",
  nodeLabelsDescription: "Какие названия показывать",
  labelMode: "Режим подписей узлов",
  none: "Нет",
  important: "Важные",
  all: "Все",
  clusterDepth: "Глубина кластеров",
  clusterDepthDescription: "Насколько дробить папки",
  clusterFolderDepth: "Глубина папок для кластеров",
  folderDepthOne: "Один уровень папок",
  folderDepthTwo: "Два уровня папок",
  folderDepthThree: "Три уровня папок",
  noteGlow: "Свечение точек",
  noteGlowDescription: "Яркость ореола заметок",
  settingsNoteGlowDescription: "Яркость ореола вокруг заметок и папок. 100% — обычный вид, 0% — точки без свечения.",
  cosmicBackground: "Космический фон",
  cosmicBackgroundDescription: "Туманности и дальние галактики",
  enable: "Включить",
  disable: "Выключить",
  scene: "Сцена",
  hideInterface: "Скрыть интерфейс",
  showInterface: "Показать интерфейс",
  refresh: "Обновить",
  refreshDescription: "Перестроить граф из vault",
  run: "Запустить",
  tagline: "ваш vault, как планета.",
  vaultSections: "Разделы хранилища",
  searchNote: "Поиск заметки",
  searchNotes: "Поиск заметок",
  graphView: "Трёхмерный граф заметок",
  emptyVault: "В этом vault пока нет Markdown-заметок.",
  close: "Закрыть",
  openNote: "Открыть заметку",
  neighborhood: "Окружение",
  nearestLinks: "Ближайшие связи заметки",
  focusDepth: "Глубина связей в фокусе",
  focusDepthOne: "Один шаг связей",
  focusDepthTwo: "Два шага связей",
  focusDepthThree: "Три шага связей",
  incomingLinks: "Входящие связи",
  outgoingLinks: "Исходящие связи",
  relatedNotes: "Связанные заметки",
  displayMode: "Режим отображения",
  sphereStyle: "Стиль сферы",
  calm: "Мягкая",
  radiant: "Сияние",
  focus: "Фокус",
  exit: "Выйти",
  loading: "Загрузка",
  buildingGraph: "Строим карту связей",
  webglError: "Не удалось запустить WebGL: {message}",
  webglUnavailable: "Не удалось запустить WebGL.",
  allNotes: "Все заметки",
  cluster: "Кластер",
  notes: "Заметок",
  links: "Связей",
  showOnSphere: "Показать на сфере",
  ribbonOpen: "Открыть CosmoGraph 3D",
  commandOpen: "Открыть трёхмерный граф знаний",
  commandRefresh: "Обновить трёхмерный граф знаний",
  settingsSphereStyle: "Стиль сферы",
  settingsSphereStyleDescription: "Выберите стандартную цветовую палитру планеты знаний.",
  settingsCosmicBackground: "Космический фон",
  settingsCosmicBackgroundDescription: "Добавляет процедурные туманности, далёкие галактики и более насыщенное звёздное поле.",
  settingsNodeLabels: "Подписи узлов",
  settingsNodeLabelsDescription: "Скрывайте подписи, показывайте только важные узлы или названия всех заметок.",
  settingsClusterDepth: "Глубина папок для кластеров",
  settingsClusterDepthDescription: "Выберите, сколько уровней папок определяет кластер. Уровень 1 объединяет заметки по корневым папкам, уровень 2 разделяет их по подпапкам.",
  depthTopLevel: "1 - корневая папка",
  depthSubfolder: "2 - подпапка",
  depthSubSubfolder: "3 - вложенная подпапка",
  settingsOpenNewTab: "Открывать заметки в новой вкладке",
  settingsOpenNewTabDescription: "Оставляет CosmoGraph открытым при переходе к заметке из панели сведений.",
  settingsRefreshAutomatically: "Обновлять автоматически",
  settingsRefreshAutomaticallyDescription: "Перестраивает граф при изменении заметок или распознанных связей.",
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, ru };

export type Translator = (key: TranslationKey, variables?: TranslationVariables) => string;

export function detectLocale(language?: string | null): Locale {
  const normalized = language?.trim().toLowerCase() ?? "";
  return normalized.split(/[-_]/u)[0] === "ru" ? "ru" : "en";
}

export function translate(locale: Locale, key: TranslationKey, variables: TranslationVariables = {}) {
  return dictionaries[locale][key].replace(/\{(\w+)\}/gu, (match, name: string) => String(variables[name] ?? match));
}

export function createTranslator(locale: Locale): Translator {
  return (key, variables) => translate(locale, key, variables);
}

type CountNoun = "note" | "link";

const countForms: Record<Locale, Record<CountNoun, readonly string[]>> = {
  en: {
    note: ["note", "notes"],
    link: ["link", "links"],
  },
  ru: {
    note: ["заметка", "заметки", "заметок"],
    link: ["связь", "связи", "связей"],
  },
};

function pluralIndex(locale: Locale, count: number) {
  if (locale === "en") return count === 1 ? 0 : 1;
  const mod10 = Math.abs(count) % 10;
  const mod100 = Math.abs(count) % 100;
  if (mod10 === 1 && mod100 !== 11) return 0;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 1;
  return 2;
}

export function formatCount(locale: Locale, count: number, noun: CountNoun) {
  return `${count} ${countForms[locale][noun][pluralIndex(locale, count)]}`;
}

export function formatGraphStatus(locale: Locale, notes: number, links: number) {
  return `${formatCount(locale, notes, "note")} · ${formatCount(locale, links, "link")}`;
}

export function formatFocusSummary(locale: Locale, notes: number) {
  return locale === "ru"
    ? `${formatCount(locale, notes, "note")} в фокусе`
    : `${formatCount(locale, notes, "note")} in focus`;
}

export function formatClusterNotePath(locale: Locale, notes: number) {
  return locale === "ru"
    ? `${formatCount(locale, notes, "note")} в кластере`
    : `${formatCount(locale, notes, "note")} in cluster`;
}
