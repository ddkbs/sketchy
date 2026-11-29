// Showcase scenes for the gallery: core features that belong to no pack.
export const SHOWCASE: { section: string; title: string; scene: string }[] = [
  ...(["paper", "whiteboard", "blueprint", "chalk"] as const).map((theme) => ({
    section: "Themes",
    title: `Theme: ${theme}`,
    scene: `title How a request travels
theme ${theme}
dir right
browser Browser @globe
api API @server !accent
db Database (cylinder)
browser -> api request
api -> db query
db --> api rows
step Request: The browser asks the API. | browser api browser->api
step Query: The API reads the data. | api db api->db`,
  })),
];
