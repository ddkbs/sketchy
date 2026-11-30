/** The example chats shown on the home page; `scene` names a file in public/scenes. */
export type Chat = {
  id: string;
  title: string;
  question: string;
  reply: string;
  blurb: string;
  scene: string;
};

export const CHATS: Chat[] = [
  {
    id: "llm",
    title: "How an LLM works",
    question: "How does an LLM pick the next word?",
    reply: "Here it is in five steps. Click through them.",
    blurb:
      "From your prompt to the next word: tokens, embeddings, attention, odds. One click per step.",
    scene: "llm",
  },
  {
    id: "shelf",
    title: "Doing it yourself",
    question: "How do I hang a shelf on a brick wall?",
    reply: "Five steps. Watch the drill, the plugs and the shelf go in.",
    blurb: "Real tools on a real wall, and every step moves them: mark, drill, plug, screw, check.",
    scene: "diy",
  },
  {
    id: "web",
    title: "Opening a website",
    question: "What actually happens when I open a website?",
    reply: "The whole trip, from your browser to the database.",
    blurb:
      "Browser, DNS, CDN, server and database on one page, and the request lighting up its path.",
    scene: "request",
  },
  {
    id: "ship",
    title: "A real process",
    question: "How does a change get from a pull request to production?",
    reply: "Four lanes, one change. Red sends it back.",
    blurb:
      "Who does what, and where it loops back: a real process in swimlanes, on blueprint paper.",
    scene: "process",
  },
  {
    id: "thunder",
    title: "On the chalkboard",
    question: "Why do I see lightning before I hear the thunder?",
    reply: "Light wins the race by a lot. Count along with me.",
    blurb:
      "A physics lesson on a chalkboard: one flash, two speeds, and a rule you can use tonight.",
    scene: "thunder",
  },
];
