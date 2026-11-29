import { useEffect, useRef, useState } from "react";
import { Hero, TEXT_MODES, type TextMode } from "./Hero";
import { Marble } from "./Marble";
import { TopBar } from "./TopBar";

const isMode = (v: string | null): v is TextMode => TEXT_MODES.some(([id]) => id === v);

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const entry = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<TextMode>(() => {
    const v = new URLSearchParams(location.search).get("text");
    return isMode(v) ? v : "invert";
  });
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("text", mode);
    history.replaceState(null, "", url);
  }, [mode]);

  return (
    <>
      <Marble thin={mode === "hairline" ? entry : undefined} />
      <TopBar />
      {/* No z-index here: the "invert" text must blend with the canvas behind it. */}
      <main>
        <Hero mode={mode} entry={entry} />
      </main>
      {import.meta.env.DEV && <ModePicker value={mode} onChange={setMode} />}
    </>
  );
}

/** Dev-only dropdown for comparing the readability ideas on the real page. */
function ModePicker({ value, onChange }: { value: TextMode; onChange: (v: TextMode) => void }) {
  const i = TEXT_MODES.findIndex(([id]) => id === value);
  const step = (d: number) => onChange(TEXT_MODES[(i + d + TEXT_MODES.length) % TEXT_MODES.length][0]);
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-1 rounded-xl border border-black/10 bg-white/90 p-1.5 font-sans text-[13px] text-[#1d1d1f] shadow-[0_12px_30px_-12px_rgba(0,0,0,.4)] backdrop-blur">
      <span className="px-2 font-mono text-[11px] uppercase tracking-wider text-black/45">Text</span>
      <button type="button" onClick={() => step(-1)} className="cursor-target rounded-md px-2 py-1 hover:bg-black/5" aria-label="Previous">
        ←
      </button>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TextMode)}
        className="cursor-target max-w-[60vw] rounded-md border border-black/10 bg-white px-2 py-1.5 outline-none"
      >
        {TEXT_MODES.map(([id, label], n) => (
          <option key={id} value={id}>
            {String(n + 1).padStart(2, "0")} · {label}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => step(1)} className="cursor-target rounded-md px-2 py-1 hover:bg-black/5" aria-label="Next">
        →
      </button>
    </div>
  );
}
