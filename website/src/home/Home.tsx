import { useRef } from "react";
import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { TopBar } from "./TopBar";

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const entry = useRef<HTMLDivElement>(null);
  return (
    <>
      <Marble clear={entry} />
      <TopBar />
      <main className="relative z-10">
        <Hero entry={entry} />
      </main>
    </>
  );
}
