// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { downloadPanel } from "../viewer/src/download-panel.js";

describe("download panel", () => {
  const boxes = (panel: HTMLElement) => [
    ...panel.querySelectorAll<HTMLInputElement>("input[type=checkbox]"),
  ];

  it("saves one file per picked step", async () => {
    const save = vi.fn(async () => true);
    const panel = downloadPanel(["First", "Second", "Third"], save);
    panel.hidden = false;
    boxes(panel)[2]!.checked = false;
    panel.dispatchEvent(new Event("submit"));
    await vi.waitFor(() => expect(panel.hidden).toBe(true));
    expect(save.mock.calls).toEqual([
      [0, "png"],
      [2, "png"],
    ]);
  });

  it("starts from the button too, where a sandbox blocks form submits", async () => {
    const save = vi.fn(async () => true);
    const panel = downloadPanel(["First"], save);
    panel.querySelector<HTMLButtonElement>(".download-go")!.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  });

  it("stops when the user cancels", async () => {
    const save = vi.fn(async () => false);
    const panel = downloadPanel(["First", "Second"], save);
    panel.dispatchEvent(new Event("submit"));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("saves the picked slides together in one file", async () => {
    const save = vi.fn(async () => true);
    const saveAll = vi.fn(async () => true);
    const panel = downloadPanel(["First", "Second", "Third"], save, saveAll);
    const one = [...panel.querySelectorAll<HTMLInputElement>("input[name=sketchy-mode]")][1]!;
    one.checked = true;
    boxes(panel)[0]!.checked = true;
    boxes(panel)[2]!.checked = false;
    [...panel.querySelectorAll<HTMLInputElement>("input[name=sketchy-format]")][2]!.checked = true;
    panel.dispatchEvent(new Event("change"));
    expect(panel.querySelector(".download-go")!.textContent).toBe("Download 1 file, 3 slides");
    panel.dispatchEvent(new Event("submit"));
    await vi.waitFor(() => expect(saveAll).toHaveBeenCalled());
    expect(saveAll.mock.calls).toEqual([[[undefined, 0, 2], "html"]]);
    expect(save).not.toHaveBeenCalled();
  });

  it("saves the whole drawing when there are no steps", async () => {
    const save = vi.fn(async () => true);
    const panel = downloadPanel(
      [],
      save,
      vi.fn(async () => true),
    );
    expect(boxes(panel)).toHaveLength(0);
    expect(panel.querySelector("input[name=sketchy-mode]")).toBeNull();
    [...panel.querySelectorAll<HTMLInputElement>("input[name=sketchy-format]")][2]!.checked = true;
    panel.dispatchEvent(new Event("submit"));
    await vi.waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls).toEqual([[undefined, "html"]]);
  });
});
