import type { FigureBlock, Pack } from "../../core/index.js";
import { lastStage, layoutStage } from "./layout.js";
import {
  CHANGE_USAGE,
  COMMON_PROPS,
  emptyStage,
  LINE_USAGE,
  parseStageLine,
  stageIssues,
  type StageData,
} from "./parse.js";
import { allThings, thingNames } from "./things.js";

/** `stage <id> [plain] [in <group>] [: title]`; thing lines and @<n> changes follow. */
export const stageBlock: FigureBlock<StageData> = {
  keyword: "stage",
  followsSteps: true,
  parts: (data) => data.items.map((i) => i.id),
  create(args, { fail }) {
    const words = args.split(/\s+/).filter(Boolean);
    if (words.some((w) => w !== "plain")) return fail("expected: stage <id> [plain] [: title]");
    return emptyStage(words.includes("plain"));
  },
  line: (data, line, { fail }) => parseStageLine(data, line, fail),
  icons: (data) =>
    [...new Set(data.items.filter((i) => i.type.startsWith("@")).map((i) => i.type.slice(1)))].map(
      (name) => (name.includes(":") ? name : `lucide:${name}`),
    ),
  checkState(data, value) {
    if (!/^\d+$/.test(value.trim()))
      return [`set a stage number, like =2 (stages go up to ${lastStage(data)})`];
    return [];
  },
  validate(data) {
    if (!data.items.length) return ["a stage needs at least one thing"];
    return stageIssues(data);
  },
  layout: (id, data, title, state) => layoutStage(id, data, title, state),
};

const thingList = () =>
  allThings()
    .map((t) => (t.props ? `${t.name} (${Object.keys(t.props).join(", ")})` : t.name))
    .join(", ");

/** Things placed by relation, with states that steps change. */
export const stagePack: Pack = {
  manifest: {
    name: "stage",
    title: "Stage",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "scenes of real things (pots, eggs, people, cars) placed by on, in, over and next to; steps move, fill, heat and change them",
    blocks: [
      {
        name: "stage",
        syntax: "stage <id> [plain] [: title]",
        summary: "Things placed by how they relate, never by coordinates; @<n> lines change them.",
      },
    ],
    get docs() {
      return `A stage shows real things and what happens to them: cooking, experiments, a day in a life. Say what stands on, in, over or next to what; Sketchy places and scales everything (a pot stays bigger than an egg).
Lines: ${LINE_USAGE}
Changes: ${CHANGE_USAGE}. Step N shows stage N unless a step sets <id>=<n>; the overview shows the start.
Moving a thing (@3 b in p) glides it there; "over" holds it tilted above the target and pours (color=yellow for what flows).
Common props: ${Object.entries(COMMON_PROPS)
        .map(([k, v]) => `${k} (${v})`)
        .join("; ")}.
Steps highlight things as <id>[<thing>]; the thing's lines glow.
Things: ${thingList()}. Anything else: @<lucide icon>, e.g. "@cheese c on board".`;
    },
    examples: [
      {
        title: "A person and a tree",
        scene: `stage s : In the park
person p ~ Ana
tree t right of p
sun sun above t
@2 p fx=sparkle`,
      },
      {
        title: "Everyday things and icons",
        scene: `stage d : On the way to school
house h ~ Home
person p right of h ~ Mia
bike b right of p
@cookie c above p ~ Snack
@1 p on b
@2 b right of h fx=sparkle

step Get on: Mia gets on her bike. | d[p]
step Ride: Off she goes. | d[b]`,
      },
    ],
  },
  figures: [stageBlock],
};

export { thingNames };
