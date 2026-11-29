import { useEffect, useState } from "react";
import { BAR_VARIANTS, type BarVariant } from "./TopBar";

const isVariant = (v: string | null): v is BarVariant => BAR_VARIANTS.some(([id]) => id === v);

/** The bar variant from ?bar=…, kept in the URL so a choice survives reloads and can be shared. */
export function useBarVariant(): [BarVariant, (v: BarVariant) => void] {
  const [variant, setVariant] = useState<BarVariant>(() => {
    const v = new URLSearchParams(location.search).get("bar");
    return isVariant(v) ? v : "label";
  });
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("bar", variant);
    history.replaceState(null, "", url);
  }, [variant]);
  return [variant, setVariant];
}

/** Dev-only dropdown for comparing the bar styles on the real page. */
export function BarPicker({ value, onChange }: { value: BarVariant; onChange: (v: BarVariant) => void }) {
  const i = BAR_VARIANTS.findIndex(([id]) => id === value);
  const step = (d: number) => onChange(BAR_VARIANTS[(i + d + BAR_VARIANTS.length) % BAR_VARIANTS.length][0]);
  return (
    <div className="fixed bottom-5 left-5 z-[60] flex items-center gap-1 rounded-xl border border-black/10 bg-white/90 p-1.5 font-sans text-[13px] text-[#1d1d1f] shadow-[0_12px_30px_-12px_rgba(0,0,0,.4)] backdrop-blur">
      <span className="px-2 font-mono text-[11px] uppercase tracking-wider text-black/45">Bar</span>
      <button type="button" onClick={() => step(-1)} className="cursor-target rounded-md px-2 py-1 hover:bg-black/5" aria-label="Previous">
        ←
      </button>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as BarVariant)}
        className="cursor-target rounded-md border border-black/10 bg-white px-2 py-1.5 outline-none"
      >
        {BAR_VARIANTS.map(([id, label], n) => (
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
