/** Where Sketchy can be installed, and the one thing each place needs (from the README). */
export type Client = {
  id: string;
  name: string;
  /** What the action does: copy a command, or open a download or install link. */
  kind: "copy" | "link";
  value: string;
  /** The verb on the button. */
  verb: string;
  note: string;
};

const RELEASE = "https://github.com/ddkbs/sketchy/releases/latest";

export const CLIENTS: Client[] = [
  {
    id: "chat",
    name: "Claude chat",
    kind: "link",
    value: RELEASE,
    verb: "Get the skill",
    note: "Upload the zip under Settings → Capabilities → Skills. Works on your phone too.",
  },
  {
    id: "desktop",
    name: "Claude desktop",
    kind: "link",
    value: RELEASE,
    verb: "Get the .mcpb",
    note: "Double-click the file and confirm. Drawings appear in the Code tab.",
  },
  {
    id: "code",
    name: "Claude Code",
    kind: "copy",
    value: "claude mcp add sketchy --scope user -- npx -y @ddkbs/sketchy",
    verb: "Copy",
    note: "Run it once in your terminal. Needs Node.js 20 or newer.",
  },
  {
    id: "codex",
    name: "Codex",
    kind: "copy",
    value: "codex mcp add sketchy -- npx -y @ddkbs/sketchy",
    verb: "Copy",
    note: "Run it once, then start a new session.",
  },
  {
    id: "cursor",
    name: "Cursor",
    kind: "link",
    value:
      "https://cursor.com/en/install-mcp?name=sketchy&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBkZGticy9za2V0Y2h5Il0sImVudiI6eyJTS0VUQ0hZX0VESVRPUiI6ImN1cnNvciJ9fQ%3D%3D",
    verb: "Add to Cursor",
    note: "Opens Cursor and asks you to confirm.",
  },
  {
    id: "vscode",
    name: "VS Code",
    kind: "link",
    value:
      "https://vscode.dev/redirect/mcp/install?name=sketchy&config=%7B%22type%22%3A%22stdio%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40ddkbs%2Fsketchy%22%5D%7D",
    verb: "Add to VS Code",
    note: "Opens VS Code and asks you to confirm.",
  },
];

/** Copies the command or opens the link; resolves once done. */
export async function act(client: Client) {
  if (client.kind === "link") {
    window.open(client.value, "_blank", "noopener");
    return;
  }
  try {
    await navigator.clipboard.writeText(client.value);
  } catch {
    /* Clipboard blocked: the command stays visible to copy by hand. */
  }
}

/** The line printed for a client: the command itself, or where the link goes. */
export const shown = (c: Client) => (c.kind === "copy" ? c.value : c.value.replace(/^https:\/\//, "").split("?")[0]);
