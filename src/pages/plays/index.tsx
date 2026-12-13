import Link from "next/link";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import SeoTags from "../../components/SeoTags";

const boardUrl = "https://trello.com/b/Ctw7Er15/games";
const splashStorageKey = "plays-splash-date";
const tiles = [
  { title: "My games", href: boardUrl, art: "horizon-forbidden-west/06", icon: "M6 7h12q3 0 4 10 0 5-6-1H8q-6 6-6 1Q3 7 6 7M6 11h4m-2-2v4m8-1h.2m2-2h.2" },
  { title: "My captures", href: "/images/screenshots/", art: "stray/01", icon: "M2 4h20v16H2zM2 17l6-6 5 5 3-3 6 6M16 8h1" },
  { title: "My reviews", href: "/blog/tags/video-game-industry/", art: "mafia-the-old-country/01", icon: "M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4" },
  { title: "My achievements", href: "https://www.trueachievements.com/gamer/bogas04", art: "god-of-war-ragnarok/11", icon: "M7 3h10v6q0 6-5 6T7 9zM7 5H3q0 7 5 7m9-7h4q0 7-5 7M12 15v5m-5 1h10" },
];

function TileIcon({path}: {path: string}) {
  return <svg aria-hidden="true" className="w-7 sm:w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={path}/></svg>;
}

function useGamepadNavigation() {
  useEffect(() => {
    let frame = 0;
    let previous = new Set<string>();
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((item) => item?.connected && item.mapping === "standard");
      const pressed = new Set<string>();
      if (pad) {
        if (pad.buttons[0]?.pressed) pressed.add("activate");
        if (pad.buttons[12]?.pressed || pad.axes[1] < -0.6) pressed.add("up");
        if (pad.buttons[13]?.pressed || pad.axes[1] > 0.6) pressed.add("down");
        if (pad.buttons[14]?.pressed || pad.axes[0] < -0.6) pressed.add("left");
        if (pad.buttons[15]?.pressed || pad.axes[0] > 0.6) pressed.add("right");
      }
      if (pressed.has("activate") && !previous.has("activate") && document.activeElement instanceof HTMLElement) {
        if (document.activeElement.matches("[data-gamepad]")) document.activeElement.click();
      }
      for (const direction of ["up", "down", "left", "right"]) {
        if (!pressed.has(direction) || previous.has(direction)) continue;
        const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-gamepad]"));
        const current = document.activeElement;
        if (!(current instanceof HTMLElement) || !elements.includes(current)) {
          elements[0]?.focus();
          break;
        }
        const from = current.getBoundingClientRect();
        const x = from.left + from.width / 2;
        const y = from.top + from.height / 2;
        const candidates = elements.filter((element) => element !== current).map((element) => {
          const rect = element.getBoundingClientRect();
          const dx = rect.left + rect.width / 2 - x;
          const dy = rect.top + rect.height / 2 - y;
          const primary = direction === "left" ? -dx : direction === "right" ? dx : direction === "up" ? -dy : dy;
          const secondary = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
          return { element, primary, score: primary + secondary * 2 };
        }).filter((candidate) => candidate.primary > 1).sort((a, b) => a.score - b.score);
        candidates[0]?.element.focus();
        break;
      }
      previous = pressed;
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frame);
  }, []);
}

export default function Plays() {
  const [showSplash, setShowSplash] = useState(false);
  const [activeTile, setActiveTile] = useState(0);
  const tileSize = (index: number) => `${activeTile === index
    ? "h-[calc(2*var(--tile-size)+0.75rem)] w-[calc(2*var(--tile-size)+0.75rem)]"
    : "h-[var(--tile-size)] w-[var(--tile-size)]"} max-sm:!h-auto max-sm:!w-full ${index === 0 ? "max-sm:col-span-3 max-sm:aspect-[1.9/1]" : "max-sm:aspect-square"} max-sm:transition-none`;
  const tileInteraction = (index: number) => ({
    onFocus: () => setActiveTile(index),
    onMouseEnter: () => setActiveTile(index),
  });
  useGamepadNavigation();
  const [time,setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}));
    tick();
    const timer = setInterval(tick, 1000);
    const navigate = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      document.querySelectorAll<HTMLElement>("[data-tile]")[(activeTile+step+tiles.length)%tiles.length]?.focus();
    };
    window.addEventListener("keydown",navigate);
    return () => {clearInterval(timer); window.removeEventListener("keydown",navigate)};
  },[activeTile]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    try {
      if (window.localStorage.getItem(splashStorageKey) === today) return;
    } catch {
      // Storage can be unavailable in private or restricted browsing contexts.
    }
    setShowSplash(true);
    const timeout = window.setTimeout(() => {
      try {
        window.localStorage.setItem(splashStorageKey, today);
      } catch {
        // The dashboard still works when the visit cannot be remembered.
      }
      if (!document.startViewTransition) {
        setShowSplash(false);
        return;
      }
      document.documentElement.dataset.playsIntro = "true";
      const transition = document.startViewTransition(() => {
        flushSync(() => setShowSplash(false));
      });
      void transition.finished.then(
        () => { delete document.documentElement.dataset.playsIntro; },
        () => { delete document.documentElement.dataset.playsIntro; },
      );
    }, 700);
    return () => {
      window.clearTimeout(timeout);
      delete document.documentElement.dataset.playsIntro;
    };
  }, []);

  return (
    <>
      <SeoTags title="plays | bogas04" description="Games, adventures, and what bogas04 is playing." pageUrl="https://bogas04.fyi/plays/" />
      {showSplash && <div aria-hidden="true" className="plays-splash pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#107c10] text-white">
        <img src="/profile.png" alt="" style={{ viewTransitionName: "plays-profile" }} className="h-24 w-24 rounded-full border-4 border-white object-cover" />
        <span style={{ viewTransitionName: "plays-profile-label" }} className="mt-5 font-[Arial,Helvetica,sans-serif] text-xl font-bold">bogas04</span>
        <span style={{ viewTransitionName: "plays-route-label" }} className="mt-2 font-[Arial,Helvetica,sans-serif] text-sm font-bold uppercase tracking-[0.3em]">plays</span>
      </div>}
      <main className="relative min-h-screen overflow-hidden bg-[#111b1e] font-[Arial,Helvetica,sans-serif] text-white">
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(0deg,#060b0f 1%,#060b0fb0 32%,transparent 73%,#0006),linear-gradient(90deg,#0005,transparent 70%),url("/img/screenshots/${tiles[activeTile].art}.jpg")` }} />
        <div className="relative mx-auto flex min-h-screen max-w-[1600px] flex-col px-5 pb-10 pt-6 sm:px-10 lg:px-16">
          <header className="flex items-center justify-between gap-4 text-sm sm:text-base">
            <Link data-gamepad href="/" aria-label="bogas04, home" className="flex items-center gap-3 text-white no-underline outline-offset-4 focus:outline-2 focus:outline-[#85d8ff]">
              <img src="/profile.png" alt="" style={{ viewTransitionName: showSplash ? "none" : "plays-profile" }} className="h-14 w-14 rounded-full object-cover" />
              <span><span style={{ viewTransitionName: showSplash ? "none" : "plays-profile-label" }} className="block font-bold">bogas04</span><span style={{ viewTransitionName: showSplash ? "none" : "plays-route-label" }} className="block text-xs font-normal text-white/80">/plays</span></span>
            </Link>
            <nav aria-label="Dashboard shortcuts" className="hidden gap-7 rounded-full bg-black/65 px-7 py-3 sm:flex">
              {tiles.map((tile,i)=><button key={tile.href} aria-label={`Focus ${tile.title}`} className={i===activeTile?"text-lime-300":""} onClick={()=>document.querySelectorAll<HTMLElement>("[data-tile]")[i]?.focus()}><TileIcon path={tile.icon}/></button>)}
            </nav>
            <time className="text-xl tabular-nums">{time}</time>
          </header>

          <div className="mt-10 sm:mt-auto sm:pt-24 lg:pt-32">
            <h1 className="mb-2 font-[Arial,Helvetica,sans-serif] text-3xl font-bold tracking-tight sm:text-5xl">{tiles[activeTile].title}</h1>
            <p className="sr-only mb-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">I love getting lost in single-player games. Here’s a little corner for the games I play and the worlds I’ve visited.</p>
            <div className="pb-5 pt-4 sm:[scrollbar-width:thin]">
              <section aria-label="Games and screenshots" className="grid grid-cols-3 gap-3 sm:flex sm:h-[calc(2*var(--tile-size)+0.75rem)] sm:w-max sm:items-end [--tile-size:clamp(100px,15vw,144px)]">
                {tiles.map((tile,i) => (
                  <Link key={tile.href} data-tile data-gamepad {...tileInteraction(i)} href={tile.href}
                    target={tile.href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer"
                    style={{backgroundImage: `linear-gradient(#0004,transparent 35%,#000e),url("/img/screenshots/${tile.art}.jpg")`}}
                    className={`flex min-w-0 shrink-0 flex-col items-start justify-between rounded-lg bg-cover bg-center p-2 text-white no-underline transition-[width,height] duration-300 motion-reduce:transition-none sm:p-2 lg:p-3 ${tileSize(i)} ${activeTile===i ? "outline-4 outline-offset-4 outline-lime-300 shadow-[0_0_35px_#89ff4680]" : ""}`}>
                    <TileIcon path={tile.icon}/>
                    <strong className="text-[clamp(.625rem,2.65vw,.875rem)] leading-tight tracking-tight sm:text-[clamp(.65rem,1.25vw,1rem)]">{tile.title}</strong>
                  </Link>
                ))}
              </section>
            </div>
            <section aria-labelledby="gamer-ids" className="mt-5 border-t border-white/25 pt-5">
              <h2 id="gamer-ids" className="mb-3 font-[Arial,Helvetica,sans-serif] text-sm font-bold uppercase tracking-wide text-white/75">Find me in games</h2>
              <dl className="flex flex-wrap gap-x-10 gap-y-4 text-sm sm:text-base">
                <div><dt className="text-white/75">Xbox</dt><dd className="font-bold">bogas04</dd></div>
                <div><dt className="text-white/75">PlayStation</dt><dd className="font-bold">bogas04</dd></div>
                <div><dt className="text-white/75">Steam</dt><dd className="font-bold">bogas_04</dd></div>
              </dl>
            </section>
            <p className="mt-7 text-sm text-white/75"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#a9df88] text-xs font-bold text-[#a9df88]">A</span> Select <span className="mx-3 text-white/40">·</span> D-pad / left stick to navigate</p>
          </div>
        </div>
      </main>
      <style jsx>{`
        .plays-splash { animation: plays-startup 3s ease-out forwards; }
        :global(html[data-plays-intro]::view-transition-group(plays-profile)),
        :global(html[data-plays-intro]::view-transition-group(plays-profile-label)),
        :global(html[data-plays-intro]::view-transition-group(plays-route-label)) {
          animation-duration: 650ms;
          animation-timing-function: cubic-bezier(.2, .8, .2, 1);
        }
        :global(html[data-plays-intro]::view-transition-group(root)) {
          animation-duration: 650ms;
        }
        @keyframes plays-startup {
          0%, 65% { opacity: 1; visibility: visible; }
          100% { opacity: 0; visibility: hidden; }
        }
        @media (prefers-reduced-motion: reduce) {
          .plays-splash { animation: none; visibility: hidden; }
        }
      `}</style>
    </>
  );
}
