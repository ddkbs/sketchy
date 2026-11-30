import { useEffect, useState } from "react";
import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { RetroInstall } from "./RetroInstall";
import { ScrollyChat } from "./ScrollyChat";
import { TapeInstall } from "./TapeInstall";
import { TicketInstall } from "./TicketInstall";
import { TopBar } from "./TopBar";

/** Install drafts to compare; dev-only picker, one of them stays. */
const INSTALLS = [
  ["crt", "Röhrenbildschirm"],
  ["tickets", "Zwei Tickets"],
  ["tape", "Kassette A/B"],
] as const;
type Install = (typeof INSTALLS)[number][0];

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const [install, setInstall] = useState<Install>(() => {
    const q = new URLSearchParams(location.search).get("dl");
    return INSTALLS.find(([id]) => id === q)?.[0] ?? "crt";
  });
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const url = new URL(location.href);
    url.searchParams.set("dl", install);
    history.replaceState(null, "", url);
  }, [install]);

  return (
    <>
      <Marble />
      <TopBar />
      <main className="relative z-10">
        <Hero />
        {/* Room to scroll: the marble settles into clean paper over this stretch. */}
        <div aria-hidden className="h-[55vh]" />
        <ScrollyChat />
        <div aria-hidden className="h-[20vh]" />
        {install === "crt" ? <RetroInstall /> : install === "tickets" ? <TicketInstall /> : <TapeInstall />}
        <div aria-hidden className="h-[30vh]" />
      </main>
      {import.meta.env.DEV && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-1 rounded-xl border border-black/10 bg-white/90 p-1.5 font-sans text-[13px] text-[#1d1d1f] shadow-[0_12px_30px_-12px_rgba(0,0,0,.4)] backdrop-blur">
          <span className="px-2 font-mono text-[11px] uppercase tracking-wider text-black/45">Install</span>
          <select
            value={install}
            onChange={(e) => setInstall(e.target.value as Install)}
            className="cursor-target rounded-md border border-black/10 bg-white px-2 py-1.5 outline-none"
          >
            {INSTALLS.map(([id, label], n) => (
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
