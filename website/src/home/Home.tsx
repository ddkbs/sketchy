import { useEffect, useState } from "react";
import { CHAT_LAYOUTS, ChatSection, type ChatLayout } from "./ChatLayouts";
import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { TopBar } from "./TopBar";

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const [layout, setLayout] = useState<ChatLayout>(() => {
    const v = new URLSearchParams(location.search).get("chat");
    return CHAT_LAYOUTS.some(([id]) => id === v) ? (v as ChatLayout) : "notebook";
  });
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("chat", layout);
    history.replaceState(null, "", url);
  }, [layout]);

  return (
    <>
      <Marble />
      <TopBar />
      <main className="relative z-10">
        <Hero />
        {/* Room to scroll: the marble settles into clean paper over this stretch. */}
        <div aria-hidden className="h-[55vh]" />
        <ChatSection layout={layout} />
        <div aria-hidden className="h-[40vh]" />
      </main>
      {import.meta.env.DEV && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-1 rounded-xl border border-black/10 bg-white/90 p-1.5 font-sans text-[13px] text-[#1d1d1f] shadow-[0_12px_30px_-12px_rgba(0,0,0,.4)] backdrop-blur">
          <span className="px-2 font-mono text-[11px] uppercase tracking-wider text-black/45">Chat</span>
          <select
            value={layout}
            onChange={(e) => setLayout(e.target.value as ChatLayout)}
            className="cursor-target rounded-md border border-black/10 bg-white px-2 py-1.5 outline-none"
          >
            {CHAT_LAYOUTS.map(([id, label], n) => (
              <option key={id} value={id}>
                {String(n + 1).padStart(2, "0")} · {label}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
