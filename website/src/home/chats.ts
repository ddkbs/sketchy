/** The example chats shown on the home page; `scene` names a file in public/scenes. */
export type Chat = { id: string; title: string; question: string; reply: string; blurb: string; scene: string };

export const CHATS: Chat[] = [
  {
    id: "llm",
    title: "How an LLM works",
    question: "How does an LLM pick the next word?",
    reply: "Here it is in five steps. Click through them.",
    blurb: "From your prompt to the next word: tokens, embeddings, attention, odds. One click per step.",
    scene: "llm",
  },
  {
    id: "web",
    title: "Opening a website",
    question: "What actually happens when I open a website?",
    reply: "The whole trip, from your browser to the database.",
    blurb: "Browser, DNS, CDN, server and database on one page, and the request lighting up its path.",
    scene: "request",
  },
  {
    id: "ship",
    title: "A real process",
    question: "How does a change get from a pull request to production?",
    reply: "Four lanes, one change. Red sends it back.",
    blurb: "Who does what, and where it loops back: a real process in swimlanes, on blueprint paper.",
    scene: "process",
  },
  {
    id: "cell",
    title: "Learning for school",
    question: "Explain cellular respiration, I have a bio test tomorrow.",
    reply: "Four steps, from sugar to ATP. Click through them.",
    blurb: "Biology homework at midnight: glucose, mitochondria and ATP, built up one step at a time.",
    scene: "cell",
  },
];
