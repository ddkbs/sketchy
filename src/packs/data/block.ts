import type { FigureBlock } from "../../core/index.js";
import type { ChartSpec, ChartType } from "../../figures/types.js";

const CHART_TYPES = new Set<ChartType>(["bar", "hbar", "line", "area", "pie", "scatter"]);
const TONE = /(?:^|\s)!(accent|muted)(?=\s|$)/;
const isNum = (w: string) => /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?%?$/i.test(w);
const num = (w: string) => Number(w.replace(/%$/, ""));

/** `chart <id> bar|hbar|line|area|pie|scatter [: title]`, then series, axis and value rows. */
export const chartBlock: FigureBlock<ChartSpec> = {
  keyword: "chart",
  core: true,
  kind: "chart",
  create(args, { fail }) {
    if (!CHART_TYPES.has(args as ChartType))
      return fail(`chart type must be one of ${[...CHART_TYPES].join(", ")}`);
    return { kind: "chart", type: args as ChartType, series: [], rows: [] };
  },
  line(s, line) {
    const [head, ...rest] = line.split(/\s+/);
    const tail = rest.join(" ");
    switch (head) {
      case "series":
        s.series = tail
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
        return true;
      case "x":
        s.xLabel = tail;
        return true;
      case "y":
        s.yLabel = tail;
        return true;
      case "unit":
        s.unit = tail;
        return true;
    }
    const toneMatch = line.match(TONE);
    const tone = toneMatch?.[1] as "accent" | "muted" | undefined;
    const plain = toneMatch ? line.replace(TONE, " ").trim() : line;
    let values: number[];
    let label: string;
    // "Q1 | 10 | 12": the label comes first, one value per series after it.
    if (plain.includes("|")) {
      const [first, ...cells] = plain.split("|").map((c) => c.trim());
      const nums = cells.flatMap((c) => c.split(/\s+/)).filter(Boolean);
      if (!nums.length || !nums.every(isNum)) return false;
      s.rows.push({
        label: first!.replace(/:$/, ""),
        values: nums.map(num),
        ...(tone ? { tone } : {}),
      });
      return true;
    }
    const words = plain.split(/\s+/);
    if (isNum(words[0]!)) {
      let k = 0;
      while (k < words.length && isNum(words[k]!)) k++;
      values = words.slice(0, k).map(num);
      label = words.slice(k).join(" ");
    } else {
      let k = words.length;
      while (k > 0 && isNum(words[k - 1]!)) k--;
      if (k === words.length) return false;
      values = words.slice(k).map(num);
      label = words.slice(0, k).join(" ").replace(/:$/, "");
    }
    s.rows.push({ label, values, ...(tone ? { tone } : {}) });
    return true;
  },
  layout: () => ({ width: 0, height: 0, prims: [] }),
};
