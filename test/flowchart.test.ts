import { describe, expect, it } from "vitest";
import { flowchart, layoutFlowchart, type Flowchart } from "../src/packs/process/flowchart.js";

function chart(lines: string): Flowchart {
  const data = flowchart.create("", {
    fail: (why) => {
      throw new Error(why);
    },
  });
  for (const line of lines.trim().split("\n"))
    if (
      !flowchart.line(data, line.trim(), {
        fail: (why) => {
          throw new Error(why);
        },
      })
    )
      throw new Error(`not a flowchart line: ${line}`);
  return data;
}

const boxOf = (prims: ReturnType<typeof layoutFlowchart>["prims"], key: string) =>
  prims.find((p) => p.key === key && (p.t === "rect" || p.t === "poly" || p.t === "ellipse"))!;

describe("flowchart layout", () => {
  const data = chart(`
    start s
    task a Check
    decision ok Fine?
    task yes Ship
    task no Fix
    end e
    s -> a
    a -> ok
    ok -> yes yes
    ok -> no no
    yes -> e
    no -> a retry
  `);
  const { prims } = layoutFlowchart("f", data, undefined, {});

  it("keeps the first branch on the main line and steps the other one down", () => {
    const y = (k: string) => {
      const p = boxOf(prims, `f[${k}]`);
      return p.t === "rect" ? p.y + p.h / 2 : p.t === "poly" ? p.points[1]![1] : 0;
    };
    expect(Math.abs(y("a") - y("yes"))).toBeLessThan(1);
    expect(y("no")).toBeGreaterThan(y("yes"));
  });

  it("puts yes and no at their corners of the diamond", () => {
    const labels = prims.filter((p) => p.t === "text" && (p.text === "yes" || p.text === "no"));
    expect(labels).toHaveLength(2);
    const [yes, no] = ["yes", "no"].map((t) => labels.find((p) => p.t === "text" && p.text === t)!);
    expect(yes!.t === "text" && no!.t === "text" && no.y > yes.y).toBe(true);
  });

  it("runs a loop back under the boxes", () => {
    const loop = prims.find((p) => p.key === "f[no->a]" && p.t === "poly");
    expect(loop?.t).toBe("poly");
    const lowest = Math.max(
      ...prims.filter((p) => p.t === "rect").map((p) => (p.t === "rect" ? p.y + p.h : 0)),
    );
    const ys = loop!.t === "poly" ? loop!.points.map((p) => p[1]) : [];
    expect(Math.max(...ys)).toBeGreaterThan(lowest);
  });

  it("tints swimlane heads", () => {
    const lanes = chart(`
      lane Customer
      start s
      lane Shop
      end e
      s -> e
    `);
    const out = layoutFlowchart("f", lanes, undefined, {}).prims;
    expect(out.filter((p) => p.t === "rect" && p.fill === "group")).toHaveLength(2);
  });

  it("widens the lane head so a long lane name keeps its words whole", () => {
    const lanes = chart(`
      lane Geschäftsführung
      start s
      lane Bank
      end e
      s -> e
    `);
    const out = layoutFlowchart("f", lanes, undefined, {}).prims;
    const words = out
      .filter((p) => p.t === "text" && p.key === "f[Geschäftsführung]")
      .map((p) => (p.t === "text" ? p.text : ""));
    expect(words.join(" ")).toBe("Geschäftsführung");
    const head = out.find((p) => p.t === "rect" && p.fill === "group");
    expect(head && head.t === "rect" && head.w).toBeGreaterThan(100);
  });
});

describe("flowchart item text", () => {
  it("reads !accent anywhere and small print after ~", () => {
    const data = chart(`
      task pay Authorize payment !accent ~ check card, reserve the amount
      task ship Ship ~ next day !muted
      task plain Just a label
    `);
    expect(data.items[0]).toMatchObject({
      label: "Authorize payment",
      note: "check card, reserve the amount",
      tone: "accent",
    });
    expect(data.items[1]).toMatchObject({ label: "Ship", note: "next day", tone: "muted" });
    expect(data.items[2]!.note).toBeUndefined();
    const texts = layoutFlowchart("f", data, undefined, {})
      .prims.filter((p) => p.t === "text")
      .map((p) => (p as { text: string }).text)
      .join(" ");
    expect(texts).not.toContain("!accent");
    expect(texts).not.toContain("~");
    expect(texts).toContain("check card");
  });
});
