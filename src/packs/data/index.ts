import type { Pack } from "../../core/index.js";
import { chartBlock } from "./block.js";
import type { ChartSpec, PlotSpec } from "../../figures/types.js";
import { layoutChart } from "./chart.js";
import { layoutPlot } from "./plot.js";

/** Numbers: charts, function plots and comparison tables. */
export const data: Pack = {
  manifest: {
    name: "data",
    title: "Data",
    version: "1.0.0",
    minCore: "0.3.0",
    summary: "bar, line, pie and scatter charts, function plots with sliders, comparison tables",
    blocks: [
      {
        name: "chart",
        syntax: "chart <id> bar|hbar|line|area|pie|scatter [: title]",
        summary: "A chart from values.",
      },
      {
        name: "plot",
        syntax: "plot <id> [: title], then fn, curve, point, slider lines",
        summary: "Function plot with draggable sliders.",
      },
      {
        name: "matrix",
        syntax: "matrix <id>, then cols A | B, then rows",
        summary: "A comparison table.",
      },
    ],
    docs: `Use chart for measured or made-up values, plot for functions (fn sin(x), slider a 0..2) and matrix for comparing options side by side. Mark the one value that matters with !accent.`,
    examples: [
      { title: "Sine", scene: "plot p : Sine\nx -6..6\nfn sin(x) ~ sin" },
      {
        title: "Options",
        scene: "matrix m : Plans\ncols Plan | Price\nFree | 0 €\nPro | 9 € !accent",
      },
    ],
  },
  figures: [chartBlock],
  layouts: {
    chart: (fig) => layoutChart(fig.spec as ChartSpec, fig.title),
    plot: (fig, state, live) => layoutPlot(fig.spec as PlotSpec, fig.title, state, live),
  },
};
