import type { Env } from "./expr.js";
import type { FigureLayout, FigureState, SceneFigure, Slider } from "./types.js";
import { registry } from "../core/index.js";
// Installs the built-in packs, which own the layouts of the figure kinds.
import "../packs/index.js";

export type { FigureLayout, FigureState, Primitive, SceneFigure } from "./types.js";

/** Lays out one figure in the given state; `live` holds slider values the user dragged. */
export function layoutFigure(fig: SceneFigure, state: FigureState = {}, live?: Env): FigureLayout {
  const s = fig.spec;
  if (s.kind === "pack") {
    const found = registry.figure(`${s.pack}.${s.block}`);
    if (!found) throw new Error(`Pack block "${s.pack}.${s.block}" is not installed.`);
    return found.block.layout(fig.id, s.data, fig.title, state, live);
  }
  const layout = registry.layoutFor(s.kind);
  if (!layout) throw new Error(`No pack lays out "${s.kind}" figures.`);
  return layout(fig, state, live);
}

/**
 * The state after each step: assignments accumulate, so step 3 shows what
 * steps 1-3 set. Index -1 (or undefined) is the overview: nothing assigned.
 */
export function stateAt(steps: { set?: FigureState }[], index: number | undefined): FigureState {
  const state: FigureState = {};
  if (index === undefined) return state;
  for (let i = 0; i <= index && i < steps.length; i++) Object.assign(state, steps[i]!.set ?? {});
  return state;
}

/**
 * Problems a reader would see in the drawings, at the start and after every
 * step, so the model can fix them before anyone looks.
 */
export function figureIssues(figures: SceneFigure[], steps: { set?: FigureState }[]): string[] {
  const issues: string[] = [];
  const states = [
    { state: {}, when: "at the start" },
    ...steps.map((_, i) => ({ state: stateAt(steps, i), when: `in step ${i + 1}` })),
  ];
  for (const fig of figures) {
    if (fig.spec.kind === "pack") {
      const spec = fig.spec;
      const found = registry.figure(`${spec.pack}.${spec.block}`);
      for (const why of found?.block.validate?.(spec.data) ?? []) issues.push(`${fig.id}: ${why}`);
      for (const { state, when } of states) {
        const value = state[fig.id];
        if (value === undefined || !found?.block.checkState) continue;
        for (const why of found.block.checkState(spec.data, value))
          issues.push(`${fig.id}: ${why} ${when}`);
      }
      continue;
    }
    issues.push(...(registry.checkFor(fig.spec.kind)?.(fig, states) ?? []));
  }
  // The same slip shows in many steps; say it once with the first one.
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const what = issue.replace(/ (at the start|in step \d+)$/, "");
    if (seen.has(what)) return false;
    seen.add(what);
    return true;
  });
}

/** The names a figure reads from step assignments. */
export function stateNames(fig: SceneFigure): string[] {
  const s = fig.spec;
  switch (s.kind) {
    case "plot":
      return s.sliders.map((x) => x.name);
    case "array":
    case "list":
    case "stack":
    case "queue":
      return [fig.id, ...s.pointers.map((p) => p.name)];
    case "tree":
    case "template":
    case "pack":
      return [fig.id];
    case "draw":
      return [fig.id, ...s.sliders.map((x) => x.name)];
    default:
      return [];
  }
}

/**
 * Blocks that follow the steps (stages) get step N's number as their state,
 * unless a step sets them itself. Returns the scene with those steps.
 */
export function followSteps<T extends { figures?: SceneFigure[]; steps: { set?: FigureState }[] }>(
  scene: T,
): T {
  const ids = (scene.figures ?? [])
    .filter((f) => {
      const s = f.spec;
      return s.kind === "pack" && registry.figure(`${s.pack}.${s.block}`)?.block.followsSteps;
    })
    .map((f) => f.id)
    .filter((id) => !scene.steps.some((step) => step.set && id in step.set));
  if (!ids.length || !scene.steps.length) return scene;
  return {
    ...scene,
    steps: scene.steps.map((step, i) => ({
      ...step,
      set: { ...Object.fromEntries(ids.map((id) => [id, String(i + 1)])), ...step.set },
    })),
  };
}

/** The sliders a figure offers its reader: plots and drawings, and pack blocks that carry some. */
export function figureSliders(fig: SceneFigure): Slider[] {
  const s = fig.spec;
  if (s.kind === "plot" || s.kind === "draw") return s.sliders;
  if (s.kind === "pack") return (s.data as { sliders?: Slider[] } | undefined)?.sliders ?? [];
  return [];
}
