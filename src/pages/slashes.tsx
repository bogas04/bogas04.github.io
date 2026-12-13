import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import SeoTags from "../components/SeoTags";

const pages = [
  { path: "/now/", name: "now", description: "A scrapbook of what life looks like lately." },
  { path: "/blog/", name: "blog", description: "Longer thoughts, stories and things I’ve learned." },
  { path: "/images/", name: "images", description: "Photos, places, people and game screenshots." },
  { path: "/plays/", name: "plays", description: "Games, adventures and the worlds I’ve visited." },
  { path: "/feeds/", name: "feeds", description: "Follow the blog, scrapbook, photos and screenshots." },
  { path: "/random/", name: "random", description: "Let the site surprise you with a random page." },
  { path: "/stats/", name: "stats", description: "A look at this site’s visitor statistics." },
  { path: "/slashes/", name: "slashes", description: "You’re here: a directory of this little website." },
];

function FolderIcon({ name, compact = false }: { name: string; compact?: boolean }) {
  const id = `folder-${name}`;
  return <svg aria-hidden="true" viewBox="0 0 64 56" className={`shrink-0 drop-shadow-[0_2px_2px_rgba(46,79,104,.25)] ${compact ? "h-6 w-7" : "h-20 w-24 lg:h-28 lg:w-32"}`}>
    <defs>
      <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c5e8f7" /><stop offset="1" stopColor="#74b0ce" /></linearGradient>
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c3e4f2" /><stop offset=".48" stopColor="#a4d2e7" /><stop offset="1" stopColor="#7fb8d4" /></linearGradient>
    </defs>
    <path d="M5 9.5A3.5 3.5 0 0 1 8.5 6h16l3 4h27a4 4 0 0 1 4 4v31a4 4 0 0 1-4 4h-46a3.5 3.5 0 0 1-3.5-3.5Z" fill={`url(#${id}-back)`} stroke="#78aac2" />
    <path d="M4.5 17.5a3 3 0 0 1 3-3h49a3 3 0 0 1 3 3l-2.5 28a3.5 3.5 0 0 1-3.5 3.5h-43A3.5 3.5 0 0 1 7 45.5Z" fill={`url(#${id}-front)`} stroke="#75a9c4" />
    <path d="M7 16h50" stroke="#eefaff" opacity=".8" />
    <g fill="none" stroke="#659ebd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".8">
      {name === "now" && <><circle cx="32" cy="32" r="9" /><path d="M32 26v6l4 3" /></>}
      {name === "blog" && <><path d="M25 22h11l5 5v16H25zM36 22v6h5" /><path d="M29 32h8M29 36h8M29 40h5" /></>}
      {name === "images" && <><rect x="22" y="25" width="20" height="16" rx="2" /><circle cx="36" cy="30" r="1.5" /><path d="m24 39 5-6 4 4 3-3 4 5" /></>}
      {name === "plays" && <><path d="M26 27h12c3 0 5 2 6 8l-1 3-4 1-4-3h-6l-4 3-4-1-1-3c1-6 3-8 6-8Z" /><path d="M27 29v5m-2.5-2.5h5M37 30h.1m3 3h.1" /></>}
      {name === "feeds" && <><circle cx="25" cy="39" r="1.2" fill="#659ebd" /><path d="M24 31a9 9 0 0 1 9 9M24 25a15 15 0 0 1 15 15" /></>}
      {name === "random" && <><path d="M24 26h4c6 0 6 12 12 12h2M39 35l3 3-3 3M24 39h4c3 0 4-3 5-6M35 29c2-2 3-3 5-3h2M39 23l3 3-3 3" /></>}
      {name === "stats" && <><path d="M23 41h19M26 38v-6M32 38V26M38 38v-9" strokeWidth="3" /></>}
      {name === "slashes" && <><rect x="23" y="24" width="18" height="19" rx="1" /><path d="M27 29h10M27 33h10M27 37h10" /></>}
    </g>
  </svg>;
}

function MobileIcon({ name }: { name: string }) {
  const colors: Record<string, string> = {
    now: "from-[#f9ada6] via-[#df504c] to-[#8c1818]",
    blog: "from-[#ffef9f] via-[#e1b640] to-[#a26b19]",
    images: "from-[#bce9fe] via-[#62afce] to-[#30648b]",
    plays: "from-[#b5ed94] via-[#50a840] to-[#1d5a28]",
    feeds: "from-[#ffdc94] via-[#f39b2b] to-[#b65416]",
    random: "from-[#e4c9ff] via-[#aa79ca] to-[#653b8b]",
    stats: "from-[#b3d2fb] via-[#628cc8] to-[#2c477a]",
    slashes: "from-[#ddd] via-[#9ba2a9] to-[#50565e]",
  };
  return <span aria-hidden="true" className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-black/30 bg-gradient-to-b shadow-[inset_0_1px_1px_rgba(255,255,255,.8),0_1px_2px_rgba(0,0,0,.3)] ${colors[name]}`}>
    <span className="pointer-events-none absolute inset-x-0 top-0 h-[47%] rounded-t-[6px] bg-gradient-to-b from-white/45 to-white/5" />
    <svg viewBox="0 0 24 24" className="relative h-5 w-5 drop-shadow-[0_1px_1px_rgba(0,0,0,.4)]" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {name === "now" && <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>}
      {name === "blog" && <><path d="M6 4h8l4 4v12H6zM14 4v5h4" /><path d="M9 12h6M9 15h6" /></>}
      {name === "images" && <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="16" cy="9" r="1" /><path d="m5 17 5-5 3 3 2-2 4 4" /></>}
      {name === "plays" && <><path d="M7 8h10c2 0 3 1 4 6l-1 2-3 1-3-2h-4l-3 2-3-1-1-2c1-5 2-6 4-6Z" /><path d="M8 10v4m-2-2h4m5-1h.1m3 2h.1" /></>}
      {name === "feeds" && <><circle cx="5" cy="19" r="1" fill="white" /><path d="M4 11a9 9 0 0 1 9 9M4 5a15 15 0 0 1 15 15" /></>}
      {name === "random" && <path d="M4 7h3c5 0 5 10 10 10h3m-3-3 3 3-3 3M4 17h3c3 0 4-3 5-5m2-3c1-1 2-2 4-2h2m-3-3 3 3-3 3" />}
      {name === "stats" && <path d="M4 19h16M7 16v-5m5 5V6m5 10V9" strokeWidth="3" />}
      {name === "slashes" && <><rect x="4" y="4" width="16" height="16" rx="1" /><path d="M8 9h8M8 12h8M8 15h8" /></>}
    </svg>
  </span>;
}

function MobileDirectory() {
  const jiggleRef = useRef<Animation | null>(null);
  useEffect(() => () => jiggleRef.current?.cancel(), []);

  return <div className="flex min-h-svh flex-col bg-[repeating-linear-gradient(90deg,#c5cedb_0px,#c5cedb_1px,#cbd4e0_1px,#cbd4e0_5px)] font-[Arial,Helvetica,sans-serif] text-[#222] sm:hidden">
    <div aria-hidden="true" className="h-5 border-b border-black/70 bg-gradient-to-b from-[#485d7a] via-[#243954] to-[#101e32]" />
    <header className="relative flex min-h-11 items-center justify-center border-b border-[#2e405a] bg-[linear-gradient(to_bottom,#b7c9df_0%,#879db9_48%,#7189aa_49%,#496485_100%)] px-20 shadow-[inset_0_1px_rgba(255,255,255,.6)]">
      <Link href="/" className="absolute left-2 rounded-md border border-[#394e68] bg-gradient-to-b from-[#a5b8d0] via-[#7189a7] to-[#506986] px-3 py-1 text-xs font-bold text-white no-underline shadow-[inset_0_1px_rgba(255,255,255,.5),0_1px_rgba(255,255,255,.2)] [text-shadow:0_-1px_#344b67]">‹ Home</Link>
      <h1 className="m-0 font-[Arial,Helvetica,sans-serif] text-lg font-bold text-white [text-shadow:0_-1px_1px_#30455d]">slashes</h1>
    </header>
    <section aria-label="Pages on this site" className="mx-auto w-full max-w-lg px-3 pb-8 pt-5">
      <p className="mx-3 mb-5 text-xs leading-relaxed text-[#40516a] [text-shadow:0_1px_rgba(255,255,255,.7)]">This site is a little time capsule of software I remember. Each page keeps a piece of an interface that stayed with me. Here you can explore them all in one place.</p>
      <p className="mb-2 ml-3 text-xs font-bold uppercase text-[#4d5e77] [text-shadow:0_1px_white]">Pages</p>
      <div className="flex flex-col gap-5">{[pages.slice(0, 4), pages.slice(4)].map((group, index) => <ul key={index} className="m-0 overflow-hidden rounded-[10px] border border-[#9ca8b8] bg-white p-0 shadow-[0_1px_0_rgba(255,255,255,.8)]">{group.map((page) => <li key={page.path} className="list-none border-b border-[#d3d3d3] last:border-b-0"><Link href={page.path} aria-current={page.name === "slashes" ? "page" : undefined} onClick={page.name === "slashes" ? (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        jiggleRef.current?.cancel();
        jiggleRef.current = event.currentTarget.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }],
          { duration: 400, easing: "ease-in-out" },
        );
      } : undefined} className="flex min-h-12 items-center gap-2.5 bg-gradient-to-b from-white to-[#f6f6f6] px-2.5 py-1.5 text-[#1d1d1d] no-underline active:from-[#4d9bea] active:to-[#1762bc]"><MobileIcon name={page.name} /><span className="min-w-0 flex-1"><span className="block text-sm font-bold">/{page.name}</span><span className="block text-[11px] leading-tight text-[#647182]">{page.description}</span></span><span aria-hidden="true" className="px-1 text-xl font-bold leading-none text-[#a5acb3]">›</span></Link></li>)}</ul>)}</div>
    </section>
  </div>;
}

export default function SlashesPage() {
  const [selected,setSelected] = useState(0);
  const [preview,setPreview] = useState(false);
  const quick = useRef<HTMLDialogElement>(null);
  const current = pages[selected];
  useEffect(()=>{if(preview) quick.current?.showModal()},[preview]);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const foldersRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (minimized || preview || confirmExit) return;

    function navigateFolders(event: KeyboardEvent) {
      const list = foldersRef.current;
      if (!list || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!window.matchMedia("(min-width: 640px)").matches) return;

      // The blue selection owns shortcuts until another control takes focus.
      const target = event.target;
      const inFolders = target instanceof Node && list.contains(target);
      const fromViewSwitch = target instanceof Element && target.closest('[aria-label="Finder view"]');
      if (target !== document.body && !inFolders && !(fromViewSwitch && event.key.startsWith("Arrow"))) return;

      if (event.key === "Enter") {
        if (inFolders) return; // Let the focused link handle Enter natively.
        event.preventDefault();
        if (!event.repeat) list.querySelector<HTMLAnchorElement>('a[tabindex="0"]')?.click();
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        if (!event.repeat) setPreview(true);
        return;
      }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const columns = view === "list" ? 1 : getComputedStyle(list).gridTemplateColumns.split(" ").length;
      const steps: Record<string, number> = {
        ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns,
        Home: -selected, End: pages.length - 1 - selected,
      };
      list.querySelectorAll<HTMLAnchorElement>("li a")[selected + steps[event.key]]?.focus();
    }

    window.addEventListener("keydown", navigateFolders);
    return () => window.removeEventListener("keydown", navigateFolders);
  }, [selected, view, minimized, preview, confirmExit]);

  const restoreRef = useRef<HTMLButtonElement>(null);
  const minimizeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const finderRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const windowContentRef = useRef<HTMLDivElement>(null);
  const heightAnimationRef = useRef<Animation | null>(null);
  const changedRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (!changedRef.current) return;
    let focusFrame = 0;
    const frame = requestAnimationFrame(() => {
      focusFrame = requestAnimationFrame(() => (minimized ? restoreRef : minimizeRef).current?.focus());
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(focusFrame);
    };
  }, [minimized]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmExit && !dialog.open) dialog.showModal();
    if (!confirmExit && dialog.open) dialog.close();
  }, [confirmExit]);

  const setWindowMinimized = (value: boolean) => {
    changedRef.current = true;
    setMinimized(value);
  };

  const selectView = (nextView: "grid" | "list") => {
    if (nextView === view) return;
    const windowElement = windowRef.current;
    if (!windowElement || maximized || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heightAnimationRef.current?.cancel();
      setView(nextView);
      return;
    }
    const fromHeight = windowElement.getBoundingClientRect().height;
    heightAnimationRef.current?.cancel();
    const content = windowContentRef.current;
    const previousTransition = content?.style.transition || "";
    if (content) {
      content.style.transition = "none";
      void content.offsetHeight;
    }
    flushSync(() => setView(nextView));
    const toHeight = windowElement.getBoundingClientRect().height;
    if (content) content.style.transition = previousTransition;
    if (Math.abs(fromHeight - toHeight) > 1) {
      heightAnimationRef.current = windowElement.animate(
        [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
        { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" },
      );
    }
  };

  return <main className={`min-h-screen bg-[#cbd4e0] font-[Lucida_Grande,Lucida_Sans_Unicode,Arial,sans-serif] text-[#222] relative isolate sm:bg-[radial-gradient(ellipse_at_68%_40%,#fff,#ffb8e8_5%,#ee68bc99_17%,transparent_45%),linear-gradient(145deg,#080b28,#312079_34%,#89379a_52%,#261963_68%,#060e2a)] sm:transition-[padding] sm:duration-500 motion-reduce:transition-none ${maximized && !minimized ? "sm:p-2" : "sm:px-6 sm:pt-[10vh] sm:pb-36"}`}>
    <SeoTags title="Slashes | bogas04" description="A directory of the pages on bogas04’s little corner of the web." pageUrl="https://bogas04.fyi/slashes/" />
    <MobileDirectory />
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden size-full sm:block">
      <defs><pattern id="stars" width="391" height="307" patternUnits="userSpaceOnUse">
        {Array.from({length:170},(_,i)=><circle key={i} cx={(i*1291%887)*.44} cy={(i*i*13%613)*.5} r={i%17?.65:1.65} fill="white" opacity={.2+i%7*.09}/>)}
      </pattern></defs><rect width="100%" height="100%" fill="url(#stars)"/>
    </svg>
    {(!maximized || minimized) && <>
      <nav aria-label="Desktop menu" className="absolute inset-x-0 top-0 hidden gap-6 bg-gradient-to-b from-white/95 to-white/65 px-6 py-1 shadow-md sm:flex">
        <b>◆　Finder</b><Link href="/">Home</Link>
        <button onClick={()=>setWindowMinimized(!minimized)}>{minimized?"Restore":"Minimize"}</button>
        <button onClick={()=>setPreview(true)}>Quick Look</button><span className="ml-auto">bogas04.fyi</span>
      </nav>
      <nav aria-label="Dock" className="absolute inset-x-0 bottom-0 mx-auto hidden w-fit items-end gap-4 bg-[linear-gradient(transparent_52%,#fff8_53%,#7778_94%,#fffa)] px-6 pb-3 sm:flex">
        {[["/","/profile.png"],["/images/","/img/travel/sri-lanka/sri-lanka-16.jpg"],["/plays/","/img/screenshots/horizon-forbidden-west/06.jpg"],["/blog/","/design/blog-botanical.webp"],["/now/","/img/now/20261208-000037-missing-tofu-spinach-dos-01.jpg"],["/feeds/","/img/travel/bali/bali-1.jpg"]].map(([url,src])=>
          <Link href={url} key={url} className="flex flex-col items-center gap-1 text-sm font-bold text-white capitalize no-underline [text-shadow:0_1px_4px_black] motion-safe:transition-transform hover:-translate-y-2 hover:scale-110"><img src={src} alt="" className="size-16 rounded-xl border-2 border-white/70 bg-white object-cover shadow-lg lg:size-20"/>{url.split("/")[1] || "Home"}</Link>)}
      </nav>
    </>}
    <dialog ref={quick} aria-label="Quick Look" onClose={()=>setPreview(false)} className="fixed inset-0 m-auto w-[min(88vw,1100px)] rounded-2xl border border-white/60 bg-black/85 p-4 text-white shadow-2xl backdrop:bg-black/30">
      <div className="mb-3 flex items-center justify-between">
        <button aria-label="Close preview" onClick={()=>quick.current?.close()}>⊗</button>
        <b>/{current.name}</b><Link href={current.path} onClick={()=>quick.current?.close()}>Open ↗</Link>
      </div>
      {preview && (selected<5 ? <div className="relative h-[70vh] overflow-hidden"><iframe title={current.name} sandbox="" tabIndex={-1} className="pointer-events-none absolute left-0 top-0 h-[160%] w-[160%] origin-top-left scale-[.625] bg-white" src={current.path}/></div> : <p className="p-12 text-center">{current.description}</p>)}
    </dialog>
    <div ref={finderRef} className="hidden sm:grid">
    <section aria-label="Minimized Finder" inert={!minimized} className={`[grid-area:1/1] z-10 w-full max-w-sm justify-self-center self-start rounded-md border border-[#62676f] bg-gradient-to-b from-[#f2f2f2] to-[#c4c4c4] p-5 text-center shadow-[0_14px_40px_rgba(12,23,47,.35),inset_0_1px_white] transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none ${minimized ? "visible translate-y-0 scale-100 opacity-100" : "invisible pointer-events-none -translate-y-3 scale-95 opacity-0"}`}><h1 className="mb-2 font-[Lucida_Grande,Arial,sans-serif] text-lg font-bold text-[#30343a]">Now what?</h1><p className="mb-4 text-xs leading-relaxed text-[#515861]">Find your way back, or let the site surprise you.</p><div className="flex justify-center gap-2"><button ref={restoreRef} type="button" onClick={() => setWindowMinimized(false)} className="rounded border border-[#888] bg-gradient-to-b from-white to-[#c6c6c6] px-3 py-2 text-xs font-bold text-[#333] shadow-[inset_0_1px_white] hover:from-[#f4f9ff]">Restore Finder</button><Link href="/random/" className="rounded border border-[#3474a5] bg-gradient-to-b from-[#d8efff] to-[#83b8e1] px-3 py-2 text-xs font-bold text-[#183f60] shadow-[inset_0_1px_white] hover:from-white no-underline">/random</Link></div></section>
    <div ref={windowRef} inert={minimized} className={`[grid-area:1/1] flex w-full flex-col justify-self-center overflow-hidden rounded-md border border-[#5e6165] bg-white shadow-[0_14px_40px_rgba(12,23,47,.45),0_2px_5px_rgba(0,0,0,.3)] transition-[max-width,min-height,opacity,transform,visibility] duration-500 ease-in-out motion-reduce:transition-none ${maximized ? "max-w-[calc(100vw-1rem)] min-h-[calc(100svh-1rem)]" : "max-w-[1000px] min-h-0 lg:[zoom:1.12]"} ${minimized ? "invisible pointer-events-none translate-y-10 scale-90 opacity-0" : "visible translate-y-0 scale-100 opacity-100"}`}>
      <header className="border-b border-[#777] bg-[linear-gradient(to_bottom,#eee_0%,#dedede_43%,#bebebe_44%,#aaa_100%)] text-[#333] shadow-[inset_0_1px_white]">
        <div className="relative flex h-7 items-center justify-center px-16">
          <div className="absolute left-3 flex items-center gap-1.5"><button type="button" aria-label="Close Finder" onClick={() => setConfirmExit(true)} className="-m-1.5 flex h-6 w-6 items-center justify-center rounded-full hover:brightness-110"><span aria-hidden="true" className="h-3 w-3 rounded-full border border-[#a54339] bg-gradient-to-b from-[#ffc5b7] via-[#f26d5a] to-[#d94032] shadow-[inset_0_1px_1px_#fff9]" /></button><button ref={minimizeRef} type="button" aria-label="Minimize Finder" onClick={() => setWindowMinimized(true)} className="-m-1.5 flex h-6 w-6 items-center justify-center rounded-full hover:brightness-110"><span aria-hidden="true" className="h-3 w-3 rounded-full border border-[#a47e32] bg-gradient-to-b from-[#fff0bb] via-[#f9cf61] to-[#dca828] shadow-[inset_0_1px_1px_#fff9]" /></button><button type="button" aria-label={maximized ? "Restore Finder size" : "Maximize Finder"} aria-pressed={maximized} onClick={() => setMaximized((value) => !value)} className="-m-1.5 flex h-6 w-6 items-center justify-center rounded-full hover:brightness-110"><span aria-hidden="true" className="h-3 w-3 rounded-full border border-[#51863d] bg-gradient-to-b from-[#e0ffce] via-[#a2df76] to-[#57ad39] shadow-[inset_0_1px_1px_#fff9]" /></button></div>
          <h1 className="m-0 font-[Lucida_Grande,Arial,sans-serif] text-xs font-bold text-[#292929] [text-shadow:0_1px_0_#fff]">slashes</h1>
        </div>
        <div className="flex h-9 items-center gap-3 px-3 pb-1"><Link href="/" aria-label="Go to home page" className="flex h-6 w-8 items-center justify-center rounded border border-[#858585] bg-gradient-to-b from-white via-[#e4e4e4] to-[#bcbcbc] text-lg leading-none text-[#555] no-underline shadow-[inset_0_1px_white,0_1px_1px_#ffffff80] hover:from-white">‹</Link><div role="group" aria-label="Finder view" className="inline-flex h-6 items-stretch overflow-hidden rounded border border-[#888] bg-gradient-to-b from-[#fafafa] to-[#bcbcbc] text-[#4d4d4d] shadow-[inset_0_1px_#fff]">{(["grid", "list"] as const).map((option) => <button key={option} type="button" aria-label={`${option === "grid" ? "Icon" : "List"} view`} aria-pressed={view === option} onClick={() => selectView(option)} className={`min-w-8 px-2 text-[12px] leading-none first:border-r first:border-[#888] ${view === option ? "bg-gradient-to-b from-[#858585] to-[#595959] text-white" : "hover:from-white"}`}><span aria-hidden="true">{option === "grid" ? "▦" : "☰"}</span></button>)}</div><button className="rounded border border-[#888] bg-gradient-to-b from-white to-[#bbb] px-3 py-0.5 text-xs" onClick={()=>setPreview(true)}>◉　Quick Look</button><p className="m-0 ml-auto text-[11px] text-[#555] [text-shadow:0_1px_0_#eee]">Places on bogas04.fyi</p></div>
      </header>
      <div ref={windowContentRef} className={`flex flex-1 flex-col transition-[min-height] duration-500 motion-reduce:transition-none sm:flex-row ${maximized ? "min-h-[calc(100svh-6.5rem)]" : view === "grid" ? "min-h-[25rem]" : "min-h-[20rem]"}`}>
        <aside className="border-b border-[#aab9ca] bg-gradient-to-b from-[#dfe9f4] to-[#c5d4e4] px-2 py-2 sm:w-44 sm:shrink-0 sm:border-b-0 sm:border-r sm:py-3" aria-label="Directory sidebar">
          <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wide text-[#718398]">▾ Places</p>
          <Link href="/" className="flex items-center gap-1.5 px-2 py-1 text-xs text-[#26384a] no-underline hover:bg-white/40"><span aria-hidden="true" className="text-[#668cab]">⌂</span> Home</Link>
          <span aria-current="page" className="flex items-center gap-1.5 border-y border-[#3377b1] bg-gradient-to-b from-[#8bc4ee] via-[#4c9bd6] to-[#2777b8] px-2 py-1 text-xs font-bold text-white [text-shadow:0_1px_1px_#285b84]"><span aria-hidden="true">▤</span> Slash pages</span>
          <p className="mt-4 mb-1 px-1 text-[10px] font-bold uppercase tracking-wide text-[#596d81]">▾ Shortcuts</p>
          {pages.slice(0,5).map((page,i)=><Link key={page.path} href={page.path} className="flex items-center gap-2 px-2 py-1.5 text-xs capitalize no-underline hover:bg-white/50">
            <span aria-hidden="true" className="w-4 text-center text-[#3f6e9c]">{["◷","✎","▧","♟","◔"][i]}</span>{page.name==="images"?"Pictures":page.name}
          </Link>)}
        </aside>
        <section aria-labelledby="directory-heading" className="min-w-0 flex-1 bg-white px-3 py-4 sm:px-5 sm:py-5">
          <h2 id="directory-heading" className="sr-only">Pages on this site</h2>
          <p className="sr-only">This site is a little time capsule of software I remember. Each page keeps a piece of an interface that stayed with me. Here you can explore them all in one place.</p>
          <ul aria-label="Folders" ref={foldersRef} className={view === "grid" ? "m-0 grid list-none grid-cols-2 gap-x-2 gap-y-4 p-0 min-[480px]:grid-cols-3 lg:grid-cols-4" : "m-0 list-none border-y border-[#d8e0e7] p-0"}>{pages.map((page, index) => <li key={page.path} className={view === "list" && selected===index ? "min-w-0 bg-[#b7dbff]" : view === "list" && index % 2 ? "min-w-0 bg-[#f0f5fa]" : "min-w-0"}><Link href={page.path} aria-current={page.name === "slashes" ? "page" : undefined} tabIndex={selected===index?0:-1} onFocus={()=>setSelected(index)}
          onDoubleClick={()=>{if(page.name!=="slashes") void router.push(page.path)}}
          onClick={page.name !== "slashes" ? event=>{
            if(event.detail && window.matchMedia("(pointer:fine)").matches && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
            }
          } : (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              finderRef.current?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)" }, { transform: "translateY(3px)" }, { transform: "translateY(0)" }], { duration: 500, easing: "ease-out" });
            }
          }} className={`group flex h-full rounded text-[#283948] no-underline hover:bg-[#e8f1fa] ${view === "grid" ? "min-h-32 flex-col items-center px-1 py-1 text-center" : "items-center gap-3 px-2 py-0.5 text-left"}`}><FolderIcon name={page.name} compact={view === "list"} /><span className={view === "grid" ? `mt-1 rounded-xl px-2 text-sm ${selected===index?"bg-[#3879d3] text-white":""}` : "w-24 shrink-0 text-xs font-bold text-[#253f55] group-hover:underline"}>/{page.name}</span><span className={view === "grid" ? "sr-only" : "min-w-0 text-[11px] leading-snug text-[#66727d]"}>{page.description}</span></Link></li>)}</ul>
        </section>
      </div>
      <div className="border-t border-[#bbb] bg-[#eee] px-4 py-2 text-xs">💽　bogas04.fyi　 ›　 📁　slashes　 ›　 /{current.name}　 ·　 {current.description}</div>
      <footer className="border-t border-[#a8adb1] bg-gradient-to-b from-[#eee] to-[#bbb] px-3 py-1 text-center text-[10px] text-[#555] shadow-[inset_0_1px_white]">{pages.length} places · made for wandering</footer>
    </div>
    </div>
    <dialog ref={dialogRef} aria-labelledby="exit-title" onClose={() => setConfirmExit(false)} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100%-2rem))] overflow-y-auto rounded-md border border-[#747c89] bg-gradient-to-b from-[#fdfdfd] to-[#e3e8ee] p-5 text-[#283443] shadow-[0_18px_60px_rgba(0,0,0,.4)] backdrop:bg-black/40"><h2 id="exit-title" className="mb-2 font-[Lucida_Grande,Arial,sans-serif] text-base font-bold">Are you sure you want to exit?</h2><p className="mb-5 text-sm text-[#4b5868]">This will take you back to the home page.</p><div className="flex justify-end gap-2"><button autoFocus type="button" onClick={() => setConfirmExit(false)} className="rounded border border-[#999] bg-gradient-to-b from-white to-[#d5d5d5] px-4 py-2 text-xs font-bold text-[#333]">Cancel</button><button type="button" onClick={() => void router.push("/")} className="rounded border border-[#407da9] bg-gradient-to-b from-[#def2ff] to-[#90bee0] px-4 py-2 text-xs font-bold text-[#174261]">Exit to home</button></div></dialog>
  </main>;
}
