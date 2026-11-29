import { Analytics } from "@vercel/analytics/react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { TAGLINE } from "./shared/content";
import { Button } from "./shared/Button";
import { ChatDemo } from "./shared/demo/ChatDemo";
import { Compare } from "./shared/demo/Compare";
import { Gallery } from "./shared/demo/Gallery";
import { SketchFrame } from "./shared/demo/SketchFrame";
import { Docs } from "./shared/Docs";
import {
  CLAUDE_CODE_INSTALL,
  CURSOR_INSTALL_URL,
  REPO_URL,
  VSCODE_INSTALL_URL,
  useDownload,
} from "./shared/lib";
import { LogoMark } from "./shared/Logo";
import { GithubButton, Nav } from "./shared/Nav";
import TargetCursor from "./vendor/TargetCursor";

const ease = [0.22, 1, 0.36, 1] as const;
const up = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease },
});

const HOME = "/";
const DOCS = "/docs/";

/** A section's small label, title and one line of text. */
function Head({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.5, ease }}
      className="mb-8 max-w-[620px]"
    >
      <p className="font-mono text-[12px] text-faint">{label}</p>
      <h2 className="mt-2 text-[clamp(26px,3.4vw,36px)] font-semibold leading-tight tracking-[-0.03em]">
        {title}
      </h2>
      {children && (
        <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">{children}</p>
      )}
    </motion.div>
  );
}

function Landing() {
  const { version } = useDownload();
  return (
    <>
      <section className="mx-auto max-w-[1120px] px-5 pt-28 sm:pt-32">
        <motion.p {...up(0)} className="font-mono text-[12px] text-faint">
          v{version ?? "0.2.0"} · open source · MIT
        </motion.p>
        <motion.h1
          {...up(0.05)}
          className="mt-4 text-[clamp(40px,6.2vw,72px)] font-semibold leading-[1.02] tracking-[-0.045em]"
        >
          Visual answers for AI chats.
        </motion.h1>
        <motion.p
          {...up(0.1)}
          className="mt-5 max-w-[56ch] text-[clamp(16px,1.4vw,18px)] leading-relaxed text-muted-foreground"
        >
          {TAGLINE}
        </motion.p>
        <motion.div {...up(0.15)} className="mt-8 flex flex-wrap items-center gap-3">
          <Button href="#install" primary>
            Get Sketchy
          </Button>
          <GithubButton size="md" />
        </motion.div>
        <motion.div {...up(0.25)} className="mt-12">
          <Compare />
        </motion.div>
      </section>

      <section className="mx-auto mt-32 max-w-[1120px] px-5">
        <Head label="Demo" title="Four real chats.">
          Every drawing below is the real viewer, not a video. Switch chats, click the steps, open
          the code Claude wrote.
        </Head>
        {/* No filter or transform on this wrapper: the drawing's fullscreen mode is position: fixed. */}
        <ChatDemo />
      </section>

      <HowItWorks />

      <section className="mx-auto mt-32 max-w-[1120px] px-5">
        <Head label="Packs" title="Not only boxes and arrows.">
          Packs bring real things for each field: pans and stoves, glassware, organs, candles,
          50 electronic parts. Your repo and your Arduino sketch work too.
        </Head>
        <Gallery />
      </section>

      <Steps />
      <Install />
      <Footer />
    </>
  );
}

const HOW = [
  ["Claude", "decides what to draw: the parts, how they connect, and the steps."],
  ["Sketchy", "decides where: anchors and auto-layout. No coordinates, ever."],
  ["Viewer", "draws it by hand, right in the chat, with steps to click through."],
] as const;

/** How it works, drawn by Sketchy itself. */
function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  const near = useInView(root, { once: true, margin: "300px 0px" });
  return (
    <section ref={root} className="mx-auto mt-32 max-w-[1120px] px-5">
      <Head label="How it works" title="Claude decides what. Sketchy decides where." />
      <div className="overflow-hidden rounded-xl border border-border bg-card p-3">
        <SketchFrame load={near} run={near} scene="how" />
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        {HOW.map(([name, text]) => (
          <p key={name} className="text-[15px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{name}</span> {text}
          </p>
        ))}
      </div>
    </section>
  );
}

/** A step lights up in red, the rest fades: the overview and one step side by side. */
function Steps() {
  return (
    <section className="mx-auto mt-32 max-w-[1120px] px-5">
      <Head label="Steps" title="One thing at a time.">
        Long explanations come in steps. The current part glows red, the rest fades back, and the
        camera can zoom in.
      </Head>
      <div className="grid gap-4 md:grid-cols-2">
        {[
          ["/gallery/request.png", "Overview"],
          ["/gallery/request-step.png", "One step lit up"],
        ].map(([src, label]) => (
          <figure key={src} className="overflow-hidden rounded-xl border border-border bg-card">
            <img src={src} alt={`A web request diagram: ${label}`} loading="lazy" className="block w-full" />
            <figcaption className="border-t border-border px-4 py-2.5 font-mono text-[12px] text-faint">
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

type Mode = "chat" | "code";

const swap = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.25, ease },
};

function Install() {
  const { href, label, skillHref } = useDownload();
  const [mode, setMode] = useState<Mode>("chat");
  return (
    <section id="install" className="mx-auto mt-32 max-w-[1120px] scroll-mt-24 px-5 pb-20">
      <Head label="Install" title="Two minutes. Where do you work?" />
      <div className="max-w-[640px]">
        <div role="group" aria-label="Where you use Sketchy" className="flex flex-wrap gap-2">
          <Button pressed={mode === "chat"} onClick={() => setMode("chat")}>
            In the chat
          </Button>
          <Button pressed={mode === "code"} onClick={() => setMode("code")}>
            While coding
          </Button>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {mode === "chat" ? (
            <motion.div key="chat" {...swap} className="mt-7">
              <ol className="space-y-2.5 text-[15px] text-muted-foreground">
                <li>
                  <span className="mr-3 font-mono text-accent">1</span>Download the Sketchy skill.
                </li>
                <li>
                  <span className="mr-3 font-mono text-accent">2</span>In Claude, open{" "}
                  <span className="text-foreground">Settings → Capabilities → Skills</span> and
                  upload it.
                </li>
                <li>
                  <span className="mr-3 font-mono text-accent">3</span>Ask Claude to explain
                  something. The drawing appears right in the chat.
                </li>
              </ol>
              <div className="mt-7">
                <Button href={skillHref} primary>
                  Download the skill
                </Button>
              </div>
              <p className="mt-4 font-mono text-[12px] text-faint">
                Claude on web, desktop and phone · no server · updates itself
              </p>
            </motion.div>
          ) : (
            <motion.div key="code" {...swap} className="mt-7 space-y-6">
              <p className="text-[15px] text-muted-foreground">
                The extension runs on your computer and adds photo labeling, SVG, PNG and
                Excalidraw export and click-to-open files.
              </p>
              <div>
                <p className="text-[14px] text-muted-foreground">
                  Claude desktop app, then start a session in the{" "}
                  <span className="text-foreground">Code</span> tab:
                </p>
                <div className="mt-3">
                  <Button href={href} primary>
                    Download for {label}
                  </Button>
                </div>
              </div>
              <div>
                <p className="text-[14px] text-muted-foreground">
                  Cursor or VS Code, one click (needs Node.js):
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button href={CURSOR_INSTALL_URL}>Add to Cursor</Button>
                  <Button href={VSCODE_INSTALL_URL}>Add to VS Code</Button>
                </div>
              </div>
              <div>
                <p className="text-[14px] text-muted-foreground">Claude Code in the terminal:</p>
                <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-card p-4 font-mono text-[12.5px] leading-relaxed">
                  {CLAUDE_CODE_INSTALL}
                </pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <a
          href={DOCS}
          className="cursor-target mt-8 inline-block text-[14px] text-muted-foreground transition-colors hover:text-foreground"
        >
          Read the docs →
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-3 px-5 py-8 text-[13px] text-faint sm:flex-row">
        <span className="flex items-center gap-2">
          <LogoMark className="size-4" /> Sketchy · MIT License
        </span>
        <span className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {[
            [DOCS, "Docs"],
            [`${REPO_URL}/blob/main/CHANGELOG.md`, "Changelog"],
            [REPO_URL, "GitHub"],
            ["https://davidkubus.dev/impressum", "Impressum"],
            ["https://davidkubus.dev/datenschutz", "Datenschutz"],
          ].map(([href, text]) => (
            <a key={text} href={href} className="cursor-target hover:text-foreground">
              {text}
            </a>
          ))}
        </span>
      </div>
    </footer>
  );
}

export default function App({ page }: { page: "home" | "docs" }) {
  return (
    <>
      <Analytics />
      <TargetCursor targetSelector=".cursor-target" spinDuration={2.4} hideDefaultCursor />
      <Nav
        home={HOME}
        docs={DOCS}
        cta={
          <Button href={`${HOME}#install`} primary size="sm">
            Install
          </Button>
        }
      />
      {page === "home" ? (
        <Landing />
      ) : (
        <>
          <Docs />
          <Footer />
        </>
      )}
    </>
  );
}
