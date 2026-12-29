<h1 align="center">CosmoGraph 3D for Obsidian</h1>

<p align="center">
  <strong>Explore your notes as a planet.</strong> Folders form regions, notes light up the surface, and links show how ideas connect.
</p>

<p align="center">
  <strong><a href="https://n1ghtmare-dev.github.io/obsidian-cosmograph/">Try the interactive demo</a></strong>
  &nbsp; · &nbsp;
  <strong><a href="https://community.obsidian.md/plugins/cosmograph">Install in Obsidian</a></strong>
  &nbsp; · &nbsp;
  <a href="https://n1ghtmare-dev.github.io/obsidian-cosmograph/cosmograph-3d.mp4?v=2">Watch 10 seconds</a>
</p>

<a href="https://n1ghtmare-dev.github.io/obsidian-cosmograph/"><img src="docs/assets/cosmograph-readme-hero-v4.jpg" alt="CosmoGraph 3D in Obsidian with folders on the left, a planet of linked notes in the center and the selected note on the right" width="100%" /></a>

<h2 align="center">4,000+ downloads on Obsidian</h2>

<p align="center">
  <a href="https://community.obsidian.md/plugins/cosmograph"><img alt="Obsidian downloads" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24.cosmograph.downloads&label=downloads&color=f08bd7&style=flat-square" /></a>
  <a href="https://github.com/n1ghtmare-dev/obsidian-cosmograph/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/n1ghtmare-dev/obsidian-cosmograph?style=flat-square&color=91a7ff" /></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-8496bd?style=flat-square" /></a>
</p>

## Try a trail of notes

Open the [sample vault](https://n1ghtmare-dev.github.io/obsidian-cosmograph/) and select **Planet of Notes**. Follow **Garden of Notes**, then **The Curious Gardener**. Watch the planet turn as you move from a project to an idea to a book. Drag to explore, scroll or pinch to zoom.

The demo uses fictional notes. It runs in a browser with WebGL 2 and never asks for your files.

## Install the Obsidian plugin

1. Open [CosmoGraph 3D in Community Plugins](https://community.obsidian.md/plugins/cosmograph) or search for **CosmoGraph 3D** under **Settings → Community plugins → Browse**.
2. Select **Install**, then **Enable**.
3. Click the orbit icon in the ribbon or run **CosmoGraph 3D: Open 3D knowledge graph** from the command palette.

Requires Obsidian 1.7.2 or later on desktop or mobile. The interface follows Obsidian’s language and supports English and Russian.

## Explore your vault

| Goal | What to do |
| --- | --- |
| Find a project | Choose a folder or search for a note. Larger folders occupy more of the planet. Adjust **Folder depth** to separate subfolders. |
| Trace an idea | Select a note, then click its link count. Pick **1**, **2** or **3** link steps to see how far the connections reach. |
| Return to writing | Choose **Open** on the note card. Enable **Open notes in a new tab** to keep the graph open alongside it. |
| Read a dense graph | Reduce **Note glow**, show only important labels or switch to **Calm**. |
| Show the planet full screen | Choose **Scene**. The controls fade away as the planet turns. Move the pointer or tap to reveal the exit control. |

CosmoGraph uses the current vault’s Markdown files and Obsidian’s link metadata. The graph updates as you edit, rename and connect notes. **Your notes stay on your device.** The plugin works offline, does not edit your notes and sends no analytics.

<details>
<summary>Manual installation and BRAT</summary>

Download `main.js`, `manifest.json` and `styles.css` from the [same release](https://github.com/n1ghtmare-dev/obsidian-cosmograph/releases/latest). Place all three in `Your Vault/.obsidian/plugins/cosmograph/`, restart Obsidian and enable **CosmoGraph 3D**.

For [BRAT](https://obsidian.md/plugins?id=obsidian42-brat), choose **Add beta plugin** and enter `https://github.com/n1ghtmare-dev/obsidian-cosmograph`. Enable the plugin in **Community plugins**.

</details>

## Next on the roadmap

Adding a note can currently move folders around the planet. The goal for 0.5.3 is to keep familiar regions in place as your vault grows.

## Feedback and development

[Report a bug](https://github.com/n1ghtmare-dev/obsidian-cosmograph/issues/new?template=bug.yml) · [Suggest a feature](https://github.com/n1ghtmare-dev/obsidian-cosmograph/issues/new?template=idea.yml) · [Build from source](docs/development.md)

If CosmoGraph helps you rediscover a note, [star the repository](https://github.com/n1ghtmare-dev/obsidian-cosmograph) so you can find it again.

Released under the [MIT License](LICENSE).
