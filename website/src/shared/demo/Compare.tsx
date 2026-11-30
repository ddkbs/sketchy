import { useInView } from "motion/react";
import { useRef, useState } from "react";
import { Note } from "../../sketch/ui";
import { SketchFrame } from "./SketchFrame";

const QUESTION = "How does a request find my app?";

/** The answer a chat gives today: correct, and a wall of text. */
const WALL = [
  "When you type your domain into the browser, the first thing that happens is a DNS lookup. The browser asks a resolver, usually run by your internet provider or a public service, to translate the human-readable domain into an IP address. The resolver may already have the answer cached; if not, it walks the DNS hierarchy from the root servers to the top-level domain servers and finally to the authoritative name server for your domain.",
  "With the IP address in hand, the browser opens a connection, negotiates TLS and sends an HTTPS request. In most modern setups that address belongs to a CDN edge server rather than your own machine. The CDN checks whether it has a fresh copy of the requested resource in its cache. If it does, it answers right away, which is fast and saves your servers work.",
  "On a cache miss, the CDN forwards the request to your origin, the app server. The app server runs your code, which typically needs data, so it queries the database, waits for the result, renders a response and sends it back through the CDN, which may cache it for the next visitor, and finally to the browser…",
];

const WORDS = WALL.join(" ").split(/\s+/).length;

/**
 * The hero: the same answer twice. On the left as text, the way chats answer today; on the
 * right as the drawing Sketchy makes of it, live in the real viewer.
 */
export function Compare() {
  const root = useRef<HTMLDivElement>(null);
  const near = useInView(root, { once: true, margin: "400px 0px" });
  const [view, setView] = useState<"text" | "drawing">("drawing");

  return (
    <div ref={root}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[14px] text-muted-foreground">
          <span className="text-faint">You asked:</span> {QUESTION}
        </p>
        {/* Phones show one answer at a time. */}
        <div className="flex rounded-md border border-border-strong p-0.5 text-[13px] lg:hidden">
          {(["text", "drawing"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded px-2.5 py-1 capitalize ${
                view === v ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section
          className={`relative overflow-hidden rounded-xl border border-border bg-card/80 lg:block ${
            view === "text" ? "block" : "hidden"
          }`}
          aria-label="The answer as text"
        >
          <Header label="Without Sketchy" hint={`${WORDS} words`} />
          <div className="relative h-[300px] overflow-hidden px-5 pb-5 lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-11 lg:h-auto">
            {WALL.map((p) => (
              <p
                key={p.slice(0, 20)}
                className="mb-3 text-[13px] leading-[1.65] text-muted-foreground"
              >
                {p}
              </p>
            ))}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-card to-transparent" />
          </div>
        </section>

        <section
          className={`overflow-hidden rounded-xl border border-foreground/30 bg-card lg:block ${
            view === "drawing" ? "block" : "hidden"
          }`}
          aria-label="The answer as a drawing"
        >
          <Header label="With Sketchy" hint="4 steps" accent />
          <div className="px-3 pb-3">
            <SketchFrame load={near} run={near} scene="request" />
          </div>
        </section>
      </div>
      <Note className="mt-3 text-right">Same answer. Click through the steps.</Note>
    </div>
  );
}

function Header({ label, hint, accent }: { label: string; hint: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <span className="flex items-center gap-2 text-[13px] font-medium">
        <span className={`size-1.5 rounded-full ${accent ? "bg-accent" : "bg-faint"}`} />
        {label}
      </span>
      <span className="font-mono text-[11.5px] text-faint">{hint}</span>
    </div>
  );
}
