import type { GraphData, GraphNode } from "../types";
const folders = {
  "Books": "Slow Reading|Attention as a Resource|Deep Focus|Habits and Spaces|Letters on Craft|The Beauty of Simple|A Short History of Maps|Thinking in Drafts|Memory Palaces|On Curiosity|Quiet Minds|The Long Walk|Patterns in Nature|How Cities Learn|Notes on Style|Light and Time|The Art of Asking|Small Experiments|Ocean Stories|Reading List|Margins and Quotes|The Listening Book|Night Sky Guide|Why We Forget|Rivers of Thought|Tools for Seeing|Winter Essays|The Curious Gardener|Everyday Physics|Good Questions",
  "Projects": "Planet of Notes|Spring Launch|Portfolio Site|Memory Podcast|Star Map App|Photo Archive|Newsletter|Reading Club|Home Library|Garden Sensors|Field Recorder|Travel Zine|Icon Set|Weekend Prototype|Open Dataset|Design System|Course Outline|Talk: Living Maps|Short Film|Launch Checklist|Community Wiki|Beta Feedback",
  "Programming": "Shader Basics|Graphs in Practice|Pure Functions|Noise and Terrain|Bloom Pass|Spatial Index|Type Narrowing|Event Loops|Caching Notes|Testing Ideas|Vector Math|Build Scripts|Render Budget|Clean Interfaces|Debug Journal|Regex Garden",
  "Ideas": "Maps over Lists|Walking and Thinking|Garden of Notes|Morning Silence|Notes as Places|Constellations|Slow Software|A Museum of Days|Letters to Later|Borders of Topics|Second Look|Questions I Keep|Color of a Week|Idea Compost|One Good Sentence|Unfinished Things",
  "Work": "Quarter Review|Calm Meetings|Team Rituals|Roadmap|Hiring Notes|Decision Log|Feedback Guide|Client Interviews|Weekly Plan|Retro Notes",
  "Travel": "Winter Lake|Forest Route|Kyoto Walks|Lisbon in May|Night Trains|Packing List|Island Week|Mountain Huts",
  "Recipes": "Sourdough|Miso Soup|Lemon Pasta|Plum Cake|Green Curry|Cold Brew",
  "Music": "Rain Playlist|Piano Sketches|Field Sounds|Synth Patches|Vinyl Shelf",
  "Languages": "Japanese Verbs|Spanish Phrases|Word Roots|Shadowing|Idioms",
};
const hubs: Record<string, string[]> = {
  "Planet of Notes": ["Maps over Lists", "Notes as Places", "Garden of Notes", "Graphs in Practice", "Shader Basics", "Constellations", "Memory Palaces", "Star Map App", "Noise and Terrain", "Talk - Living Maps", "Walking and Thinking", "Night Sky Guide"],
  "Constellations": ["Night Sky Guide", "Star Map App", "Patterns in Nature", "Borders of Topics", "Field Sounds", "Winter Lake", "Memory Palaces"],
  "Garden of Notes": ["Idea Compost", "The Curious Gardener", "Slow Reading", "Garden Sensors", "Second Look", "Notes as Places", "Weekly Plan"],
  "Shader Basics": ["Noise and Terrain", "Bloom Pass", "Vector Math", "Render Budget", "Light and Time", "Star Map App"],
  "Slow Reading": ["Deep Focus", "Margins and Quotes", "Reading Club", "Attention as a Resource", "Morning Silence", "Winter Essays"],
};
const nodes: GraphNode[] = [];
function add(group: string, title: string) {
  nodes.push({ id: title, group, title, path: group + "/" + title + ".md" });
}
for (let i = 0; i < 46; i++) {
  add("Daily", new Date(Date.UTC(2026, 8, 3 + i * 2)).toISOString().slice(0, 10));
}
for (const [group, titles] of Object.entries(folders)) {
  for (const title of titles.split("|")) add(group, title.replace(":", " -"));
}

export const demoVault: GraphData = {
  nodes,
  edges: nodes.flatMap(({ id }, index) => {
    const targets = hubs[id] ?? (index % 2 === 0 ? [nodes[(index * 37 + 11) % nodes.length].id] : []);
    return targets.filter(target => target !== id).map(target => ({ source: id, target }));
  }),
};
