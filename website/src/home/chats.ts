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
    id: "eggs",
    title: "In the kitchen",
    question: "How do I make really soft scrambled eggs?",
    reply: "Low heat and patience. Watch the pan.",
    blurb:
      "The butter melts, the eggs go in, the spoon stirs, the steam rises. Four steps at the stove.",
    scene: "eggs",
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
    id: "respiration",
    title: "On the chalkboard",
    question: "How do my cells actually turn sugar into energy?",
    reply: "Cellular respiration, from the glucose ring to ATP.",
    blurb:
      "Real structural formulas, glycolysis, the Krebs cycle and the electron transport chain, from sugar to ATP on a chalkboard.",
    scene: "respiration",
  },
];
