export type DownloadFormat = "png" | "svg" | "html";
/** `undefined` stands for the whole drawing. */
export type DownloadChoice = number | undefined;
/** Saves one file; resolves to false to stop, for example when the user cancels. */
export type SaveOne = (choice: DownloadChoice, format: DownloadFormat) => Promise<boolean>;
/** Saves the picked slides together in one file. */
export type SaveAll = (choices: DownloadChoice[], format: DownloadFormat) => Promise<boolean>;

const FORMATS: { format: DownloadFormat; label: string }[] = [
  { format: "png", label: "PNG" },
  { format: "svg", label: "SVG" },
  { format: "html", label: "HTML" },
];

/**
 * Asks what to save and as what. With steps, the reader picks the slides (the
 * whole drawing and any of the steps) and whether they go into one file or a
 * file each. Without steps there is only the whole drawing to save.
 */
export function downloadPanel(steps: string[], save: SaveOne, saveAll?: SaveAll): HTMLElement {
  const panel = document.createElement("form");
  panel.className = "download-panel";
  panel.hidden = true;
  // Arrow keys and Escape also drive the stepper behind the panel.
  panel.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") panel.hidden = true;
  });

  const stepped = steps.length > 0;
  const modes = (
    [
      ["each", "One file per slide"],
      ["one", "All in one file"],
    ] as const
  ).map(([mode, label], i) => {
    const radio = check("radio", label, i === 0);
    radio.input.name = "sketchy-mode";
    return { mode, ...radio };
  });

  const list = document.createElement("div");
  list.className = "download-list";
  const choices = [undefined, ...steps.keys()].map((choice) => {
    const label = choice === undefined ? "Whole drawing" : `${choice + 1}. ${steps[choice]}`;
    const box = check("checkbox", label, !stepped || choice !== undefined);
    list.appendChild(box.row);
    return { choice, input: box.input };
  });

  const all = plainButton("All", () => choices.forEach((c) => (c.input.checked = true)));
  const none = plainButton("None", () => choices.forEach((c) => (c.input.checked = false)));
  const pick = row(all, none);

  const formats = FORMATS.map(({ format, label }, i) => {
    const radio = check("radio", label, i === 0);
    radio.input.name = "sketchy-format";
    return { format, ...radio };
  });

  // A plain button, not a form submit: inside a sandboxed frame without allow-forms the browser
  // blocks a submit silently, and the download would never start.
  const submit = document.createElement("button");
  submit.type = "button";
  submit.className = "download-go";
  submit.onclick = () => {
    if (!busy) void run();
  };
  const close = plainButton("Close", () => (panel.hidden = true));
  const formatRow = row(...formats.map((f) => f.row));
  if (stepped && saveAll) panel.append(row(...modes.map((m) => m.row)));
  if (stepped) panel.append(pick, list);
  panel.append(formatRow, row(submit, close));

  let busy = false;
  const together = () => stepped && Boolean(saveAll) && modes[1]!.input.checked;
  const sync = () => {
    const count = choices.filter((c) => c.input.checked).length;
    submit.disabled = busy || count === 0;
    submit.textContent = together()
      ? `Download 1 file, ${count} ${count === 1 ? "slide" : "slides"}`
      : `Download ${count} ${count === 1 ? "file" : "files"}`;
  };
  panel.addEventListener("change", sync);
  pick.addEventListener("click", sync);
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!busy) void run();
  });

  async function run(): Promise<void> {
    const format = formats.find((f) => f.input.checked)!.format;
    const picked = choices.filter((c) => c.input.checked).map((c) => c.choice);
    busy = true;
    sync();
    try {
      if (together()) {
        if (!(await saveAll!(picked, format))) return;
      } else {
        for (const choice of picked) if (!(await save(choice, format))) return;
      }
      panel.hidden = true;
    } finally {
      busy = false;
      sync();
    }
  }
  sync();
  return panel;
}

function check(type: "checkbox" | "radio", text: string, checked: boolean) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = type;
  input.checked = checked;
  label.append(input, text);
  return { row: label, input };
}

function row(...children: HTMLElement[]): HTMLElement {
  const div = document.createElement("div");
  div.className = "download-row";
  div.append(...children);
  return div;
}

function plainButton(label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = onClick;
  return b;
}
