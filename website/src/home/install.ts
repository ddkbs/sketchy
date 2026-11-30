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

// Three tickets on purpose: the chat, Claude Code, and one line for every other app.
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
    id: "code",
    name: "Claude Code",
    kind: "copy",
    value: "claude mcp add sketchy --scope user -- npx -y @ddkbs/sketchy",
    verb: "Copy",
    note: "Run it once in your terminal. Needs Node.js 20 or newer.",
  },
  {
    id: "other",
    name: "Other apps",
    kind: "copy",
    value: "npx -y @ddkbs/sketchy",
    verb: "Copy",
    note: "Cursor, VS Code, Codex or any MCP client. Setup for each is in the docs.",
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
