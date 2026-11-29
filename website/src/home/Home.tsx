import { BarPicker, useBarVariant } from "./BarPicker";
import { Marble } from "./Marble";
import { TopBar } from "./TopBar";

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  const [bar, setBar] = useBarVariant();
  return (
    <>
      <Marble />
      <TopBar variant={bar} />
      <main className="relative z-10 min-h-screen" />
      {import.meta.env.DEV && <BarPicker value={bar} onChange={setBar} />}
    </>
  );
}
