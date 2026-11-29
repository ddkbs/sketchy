import { FX } from "../../figures/types.js";
import { findThing, thingNames } from "./things.js";

/**
 * A stage: things placed by how they relate (the pot on the stove, the
 * butter in the pot), never by coordinates. Lines starting with @<n> change
 * the stage from stage n on, so steps can move, fill, heat and crack things.
 *
 *   stage k : Scrambled eggs
 *   stove s ~ Stove
 *   pan p on s
 *   bowl b right of s
 *   egg e in b
 *   @2 s heat=2
 *   @3 e in p state=cracked
 *   @4 p fx=sizzle
 */

export type RelKind = "on" | "in" | "over" | "above" | "left-of" | "right-of" | "next-to";

export const REL_KINDS: readonly RelKind[] = [
  "on",
  "in",
  "over",
  "above",
  "left-of",
  "right-of",
  "next-to",
];

export type Relation = { kind: RelKind; target: string };

export type StageItem = {
  id: string;
  /** A thing name, or "@<lucide name>" for an icon. */
  type: string;
  label?: string;
  rel?: Relation;
  props: Record<string, string>;
  tone?: "accent" | "muted";
  /** First stage it is on; 0 for from the start. */
  from: number;
};

export type StageChange = {
  at: number;
  id: string;
  /** A new place; `null` takes it off whatever it was on, onto the floor. */
  rel?: Relation | null;
  props: Record<string, string>;
  label?: string;
  tone?: "accent" | "muted";
  gone?: boolean;
};

export type StageData = {
  items: StageItem[];
  changes: StageChange[];
  /** No counter line under the things. */
  plain?: boolean;
  /** Icons for "@name" things, filled in by the scene layout. */
  iconData?: Record<string, { body: string; width: number; height: number }>;
};

const ID = /^[A-Za-z][\w-]*$/;

/** Words for relations, longest first so "left of" wins over "left". */
const REL_WORDS: [string, RelKind][] = [
  ["on top of", "on"],
  ["next to", "next-to"],
  ["left of", "left-of"],
  ["right of", "right-of"],
  ["left-of", "left-of"],
  ["right-of", "right-of"],
  ["next-to", "next-to"],
  ["beside", "next-to"],
  ["into", "in"],
  ["inside", "in"],
  ["onto", "on"],
  ["on", "on"],
  ["in", "in"],
  ["over", "over"],
  ["above", "above"],
];

/** Common props every thing understands. */
export const COMMON_PROPS: Record<string, string> = {
  size: "scale, e.g. size=1.5",
  turn: "degrees it is turned, e.g. turn=30",
  flip: "mirrored: flip=yes",
  fx: `looping motion, one or more of ${FX.join(", ")} (comma separated)`,
};

export const LINE_USAGE =
  "<thing> <id> [on|in|over|above|left of|right of|next to <id>] [key=value …] [!accent|!muted] [~ label]";

export const CHANGE_USAGE =
  "@<stage> <id> [on|in|over|above|left of|right of|next to <id> | floor] [key=value …] [gone] [~ label]";

export function emptyStage(plain: boolean): StageData {
  return { items: [], changes: [], ...(plain ? { plain: true } : {}) };
}

type Rest = {
  rel?: Relation | null;
  props: Record<string, string>;
  label?: string;
  tone?: "accent" | "muted";
  gone?: boolean;
};

/** Reads the part of a line after "<thing> <id>" or "@n <id>". */
function readRest(text: string, fail: (why: string) => never, usage: string): Rest {
  const tilde = /(^|\s)~(\s|$)/.exec(text);
  const label = tilde ? text.slice(tilde.index + tilde[0].length).trim() || undefined : undefined;
  let words = (tilde ? text.slice(0, tilde.index) : text).trim().split(/\s+/).filter(Boolean);
  const out: Rest = { props: {} };
  if (label) out.label = label;
  while (words.length) {
    const phrase = words.join(" ");
    const rel = REL_WORDS.find(([w]) => phrase === w || phrase.startsWith(`${w} `));
    if (rel) {
      const used = rel[0].split(" ").length;
      const target = words[used];
      if (!target || !ID.test(target))
        return fail(`"${rel[0]}" needs the id of a thing after it; ${usage}`);
      out.rel = { kind: rel[1], target };
      words = words.slice(used + 1);
      continue;
    }
    const word = words.shift()!;
    if (word === "floor") out.rel = null;
    else if (word === "gone") out.gone = true;
    else if (word === "!accent" || word === "!muted")
      out.tone = word.slice(1) as "accent" | "muted";
    else if (/^[a-z][\w-]*=\S+$/.test(word)) {
      const [key, value] = word.split("=") as [string, string];
      if (key === "fx")
        for (const fx of value.split(","))
          if (!(FX as readonly string[]).includes(fx))
            return fail(`unknown fx "${fx}"; use ${FX.join(", ")}`);
      out.props[key] = value;
    } else return fail(`did not understand "${word}"; ${usage}`);
  }
  return out;
}

/** Reads one line of a stage block; false when it is not a stage line. */
export function parseStageLine(
  data: StageData,
  line: string,
  fail: (why: string) => never,
): boolean {
  const text = line.trim();
  if (!text) return false;
  const change = /^@(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(text);
  if (change) {
    const at = Number(change[1]);
    const [first, rest = ""] = [change[2]!, change[3] ?? ""];
    // "@3 egg e2 in b" brings a new thing in at stage 3.
    const second = rest.split(/\s+/)[0] ?? "";
    const known = data.items.some((i) => i.id === first);
    if (
      !known &&
      isThingType(first) &&
      ID.test(second) &&
      !data.items.some((i) => i.id === second)
    ) {
      const item = readItem(`${first} ${rest}`, fail);
      data.items.push({ ...item, from: at });
      return true;
    }
    if (!known)
      return fail(`@${at} names "${first}", which is no thing on this stage yet; ${CHANGE_USAGE}`);
    const parsed = readRest(rest, fail, CHANGE_USAGE);
    data.changes.push({ at, id: first, ...parsed });
    return true;
  }
  // A line that names no thing ends the stage (a step, a node); one shaped like a stage line is a slip.
  const first = text.split(/\s+/)[0]!;
  if (!isThingType(first) && !STAGE_SHAPED.test(text)) return false;
  const item = readItem(text, fail);
  if (data.items.some((i) => i.id === item.id))
    return fail(`"${item.id}" is on this stage already; change it with @<stage> ${item.id} …`);
  data.items.push(item);
  return true;
}

/** Looks like "<thing> <id> on <id>" or carries props, so an unknown thing name is a typo. */
const STAGE_SHAPED =
  /^\S+\s+[A-Za-z][\w-]*\s+(on|in|into|over|above|beside|left|right|next|onto|inside)\s|^\S+\s+[A-Za-z][\w-]*\s+\S*=/;

const isThingType = (word: string) => word.startsWith("@") || !!findThing(word);

function readItem(text: string, fail: (why: string) => never): StageItem {
  const m = /^(\S+)\s+(\S+)(?:\s+(.*))?$/.exec(text);
  if (!m) return fail(`expected: ${LINE_USAGE}`);
  const [type, id, rest = ""] = [m[1]!, m[2]!, m[3] ?? ""];
  if (!isThingType(type))
    return fail(
      `unknown thing "${type}"; use one of ${thingNames().join(", ")}, or @<lucide icon> for anything else`,
    );
  if (!ID.test(id)) return fail(`"${id}" is no id; ids are letters, digits, _ or -`);
  const parsed = readRest(rest, fail, LINE_USAGE);
  if (parsed.gone)
    return fail("a thing starts on the stage; take it off later with @<n> <id> gone");
  return {
    id,
    type: findThing(type)?.name ?? type,
    props: parsed.props,
    from: 0,
    ...(parsed.rel ? { rel: parsed.rel } : {}),
    ...(parsed.label ? { label: parsed.label } : {}),
    ...(parsed.tone ? { tone: parsed.tone } : {}),
  };
}

/** Targets that do not exist and things that would end up inside themselves. */
export function stageIssues(data: StageData): string[] {
  const issues: string[] = [];
  const ids = new Set(data.items.map((i) => i.id));
  const rels = [
    ...data.items.map((i) => ({ id: i.id, rel: i.rel })),
    ...data.changes.map((c) => ({ id: c.id, rel: c.rel ?? undefined })),
  ];
  for (const { id, rel } of rels) {
    if (!rel) continue;
    if (!ids.has(rel.target))
      issues.push(`${id} is ${rel.kind} "${rel.target}", which is no thing here`);
    else if (rel.target === id) issues.push(`${id} cannot be ${rel.kind} itself`);
  }
  return issues;
}
