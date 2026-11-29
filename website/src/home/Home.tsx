import { Chats } from "./Chats";
import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { TopBar } from "./TopBar";

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  return (
    <>
      <Marble />
      <TopBar />
      <main className="relative z-10">
        <Hero />
        <Chats />
      </main>
    </>
  );
}
