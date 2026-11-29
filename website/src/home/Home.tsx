import { useEffect, useState } from "react";
import { Hero } from "./Hero";
import { Marble, type Surface } from "./Marble";
import { TopBar } from "./TopBar";

const SURFACES: [Surface, string][] = [
  ["chalk", "Kreidetafel: Tinte flutet und trocknet zu Schiefer"],
  ["blueprint", "Blueprint: Ringe verblassen, Raster erscheint"],
  ["mat", "Schneidematte: grün mit Raster"],
  ["clean", "Ruhiger Marmor: Ringe lösen sich auf, cleanes Papier"],
];

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const [surface, setSurface] = useState<Surface>(() => {
    const v = new URLSearchParams(location.search).get("bg");
    return SURFACES.some(([id]) => id === v) ? (v as Surface) : "chalk";
  });
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("bg", surface);
    history.replaceState(null, "", url);
  }, [surface]);

  return (
    <>
      <Marble surface={surface} />
      <TopBar />
      <main className="relative z-10">
        <Hero />
        {/* Room to scroll: the marble turns into the neutral surface over this stretch. */}
        <div aria-hidden className="h-[200vh]" />
      </main>
      {import.meta.env.DEV && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-1 rounded-xl border border-black/10 bg-white/90 p-1.5 font-sans text-[13px] text-[#1d1d1f] shadow-[0_12px_30px_-12px_rgba(0,0,0,.4)] backdrop-blur">
          <span className="px-2 font-mono text-[11px] uppercase tracking-wider text-black/45">Ziel</span>
          <select
            value={surface}
            onChange={(e) => setSurface(e.target.value as Surface)}
            className="cursor-target rounded-md border border-black/10 bg-white px-2 py-1.5 outline-none"
          >
            {SURFACES.map(([id, label], n) => (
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
