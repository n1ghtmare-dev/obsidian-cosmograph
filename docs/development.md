# Developing CosmoGraph

Use Node.js 22.12+ and npm. The plugin and the browser builds share the Three.js renderer.

```bash
git clone https://github.com/n1ghtmare-dev/obsidian-cosmograph.git
cd obsidian-cosmograph
npm ci
npm test
npm run lint
npm run build
npm run build:demo
```

- **Plugin** — `npm run build:plugin` creates `main.js`. Copy it with `manifest.json` and `styles.css` into `.obsidian/plugins/cosmograph/` in a test vault, restart Obsidian and enable the plugin.
- **Public demo** — `npm run build:demo` writes a standalone site to `dist/demo/`. Publish only that directory to the root of `gh-pages`, with an empty `.nojekyll` file. The entry point is [demo.ts](../src/demo.ts). Its [sample notes](../src/data/demoVault.ts) are synthetic.
- **Local prototype** — `npm run dev` starts the original Russian web app. Use **Открыть vault** to select a local folder of Markdown files. The browser parses wikilinks locally. Use `npm run build:web` and `npm run preview` to test a production build. Build the public demo last because the prototype build replaces `dist/`.

For a pull request, keep changes focused and run the checks above. Include a screenshot or short recording of UI changes using fictional data.


## How it works

```text
Markdown vault
      |
      v
Local file parser
      |
      v
Notes, wikilinks, and folders
      |
      v
Spherical layout and procedural terrain
      |
      v
Interactive Three.js knowledge graph
```

| Area | Responsibility |
| --- | --- |
| `src/vault.ts` | Reads Markdown files and resolves Obsidian-style wikilinks. |
| `src/graph/SphericalGraph.ts` | Builds the terrain, nodes, links, labels, lighting, and interactions. |
| `src/main.ts` | Connects the graph renderer to search, vault selection, and note details. |
| `src/data/sample.ts` | Provides a sample vault graph for instant local preview. |
| `src/obsidian/plugin.ts` | Registers the Obsidian view, commands, ribbon action, and settings. |
| `src/obsidian/CosmographView.ts` | Hosts the full graph interface inside an Obsidian `ItemView`. |
| `src/obsidian/vaultGraph.ts` | Builds live graph data from the Obsidian vault and metadata cache. |

The renderer remains separate from the Obsidian API, so the web prototype can continue as a visual laboratory while the native plugin uses the same rendering engine inside an Obsidian `ItemView`.
