import { loadRepoInfo } from "../shared/lib";

/** Where Sketchy can be installed, and the one thing each place needs (from the README). */
export type Client = {
  id: string;
  name: string;
  /** What the action does: copy a command, or download the latest skill zip. */
  kind: "copy" | "download";
  value: string;
  /** The verb on the button. */
  verb: string;
  note: string;
};

const RELEASE = "https://github.com/ddkbs/sketchy/releases/latest";

// Two ways on purpose: the chat loads Sketchy as a skill, every other app runs the MCP server.
export const CLIENTS: Client[] = [
  {
    id: "chat",
    name: "Claude chat",
    kind: "download",
    value: RELEASE,
    verb: "Get the skill",
    note: "Upload the zip under Settings → Capabilities → Skills. Works on your phone too.",
  },
  {
    id: "mcp",
    name: "Everywhere else",
    kind: "copy",
    value: "claude mcp add sketchy --scope user -- npx -y @ddkbs/sketchy",
    verb: "Copy",
    note: "Claude Code, once in your terminal. Cursor, VS Code, Codex: the same npx command as an MCP server.",
  },
];

/**
 * Copies the command, or downloads the skill zip of the latest release straight away. GitHub
 * serves release files as attachments, so going to the file's address downloads it and the page
 * stays. If the release cannot be looked up, the releases page opens instead.
 */
export async function act(client: Client) {
  if (client.kind === "download") {
    const { skill } = await loadRepoInfo();
    if (skill) window.location.href = skill;
    else window.open(client.value, "_blank", "noopener");
    return;
  }
  try {
    await navigator.clipboard.writeText(client.value);
  } catch {
    /* Clipboard blocked: the command stays visible to copy by hand. */
  }
}

/** The line printed for a client: the command itself, or where the link goes. */
export const shown = (c: Client) =>
  c.kind === "copy" ? c.value : c.value.replace(/^https:\/\//, "").split("?")[0];
