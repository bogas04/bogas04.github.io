import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter } from "next/router";
import React, {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";

import SeoTags from "../components/SeoTags";
import RichText from "../components/home/RichText";
import homeContent from "../data/home.json";
import type { HomeContent } from "../utils/homeContent";

const { workExperience, travelDestinations, talks, socialLinks, heroLinks, education, settings: [settings] } = homeContent as HomeContent;

import GithubIcon from "../components/icons/github";
import Section from "../layout/section";

import { getNowPostSummaries, getBlogPostSummaries } from "../utils/blog";
import { getGalleryManifest } from "../utils/gallery-server";
import { getHomeTileImages, getHomeTileUrl } from "../utils/gallery";

type StartTiles = { tiles: Record<string, { photo?: string; caption?: string }> };

export function getStaticProps(): { props: StartTiles } {
  const manifest = getGalleryManifest();
  const { now, images, plays } = getHomeTileImages(manifest);
  const latestTitle = getBlogPostSummaries()[0]?.title;
  return { props: { tiles: {
    now: { photo: getHomeTileUrl(now), caption: getNowPostSummaries()[0]?.title || "" },
    blog: { photo: "/design/blog-botanical.webp", caption: latestTitle ? `“${latestTitle}”` : "" },
    images: { photo: getHomeTileUrl(images), caption: images?.albumTitle || "" },
    plays: { photo: getHomeTileUrl(plays) },
  } } };
}

function HomePage({tiles}: StartTiles) {
  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

    return () => {
      root.style.scrollBehavior = previousScrollBehavior;
    };
  }, []);

  return (
    <>
      <SeoTags
        title={settings.name}
        description={settings.seoDescription}
        imageUrl={settings.profileImage}
        pageUrl="https://bogas04.fyi/"
      />
      <main id="top">
        <Hero tiles={tiles} />
        <Work />
        <Travel />
        <Education />
        <Talks />
        <Social tiles={tiles} />
      </main>
    </>
  );
}

export default HomePage;

function Hero({tiles}: StartTiles) {
  const links = heroLinks;

  return (
    <section className="relative bg-[#6934c6] px-[5%] pb-20 pt-16 text-white sm:pt-10 lg:flex lg:min-h-[94svh] lg:items-center lg:py-20">
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-11 sm:gap-8 lg:grid-cols-[.79fr_1fr] lg:gap-[5%]">
        <div>
          <div className="flex items-center gap-5 lg:block">
            <img src={settings.profileImage} alt={`Portrait of ${settings.name}`} className="ml-2 size-20 -rotate-6 object-cover shadow-[7px_7px_#d8baff] lg:size-36" />
            <h1 className="m-0 font-display text-[clamp(4rem,15vw,8rem)] leading-tight tracking-[-.07em] lg:text-[clamp(7rem,12vw,12rem)]">{settings.name}</h1>
          </div>
          <p className="mt-8 max-w-2xl text-base leading-[1.75] sm:mt-6 sm:text-lg sm:leading-relaxed lg:mt-1 lg:text-[clamp(1.15rem,1.65vw,1.55rem)]">{settings.intro}</p>
        </div>
      <nav aria-label="Find me online" className="grid w-full grid-cols-2 gap-3.5 sm:gap-2.5">
        {(() => {
          const renderLink = ({ label, subtitle, href, icon }: (typeof links)[number], compact = false) => {
          const external = /^(?:https?:)?\/\//.test(href);
          const glyph = (
            <span aria-hidden="true" className={`flex shrink-0 items-center justify-center ${compact ? "size-6 sm:size-12" : "size-8 sm:size-12"}`}>
              {icon === "images" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-full w-full"><rect x="3" y="3" width="18" height="18" rx="1" /><circle cx="16.5" cy="8" r="1.5" fill="currentColor" stroke="none" /><path d="m4 18 5-5 4 4 2-2 5 5" /></svg>}
              {icon === "plays" && <svg viewBox="0 0 48 40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-full w-full"><path d="M13 9h22c4.5 0 7.2 2.7 8.4 7.3l2.5 9.5c1.1 4.3-3.1 6.8-6.2 4.3l-5.8-4.6H14.1l-5.8 4.6c-3.1 2.5-7.3 0-6.2-4.3l2.5-9.5C5.8 11.7 8.5 9 13 9Z" /><path d="M13 14v7M9.5 17.5h7" /><g fill="currentColor" stroke="none"><circle cx="34" cy="13.5" r="1.35" /><circle cx="30" cy="17.5" r="1.35" /><circle cx="38" cy="17.5" r="1.35" /><circle cx="34" cy="21.5" r="1.35" /></g></svg>}
              {icon === "now" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-full w-full"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" strokeLinecap="square" /></svg>}
              {icon === "blog" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-full w-full"><path d="m4 20 4.5-1 11-11-3.5-3.5-11 11L4 20ZM14.5 6 18 9.5" strokeLinejoin="round" /></svg>}
              {icon === "random" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-full w-full"><path d="M3 6h3c5 0 5 12 10 12h5m-3-3 3 3-3 3M3 18h3c3 0 4-3 6-6m2-3c1-2 2-3 5-3h2m-3-3 3 3-3 3" /></svg>}
              {icon === "feeds" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" className="h-full w-full"><circle cx="5" cy="19" r="1.5" fill="currentColor" stroke="none" /><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" /></svg>}
              {icon === "slashes" && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-full w-full"><path d="M9 3 4 21M20 3l-5 18" /></svg>}
              {icon === "linkedin" && <span className="font-sans text-4xl font-black leading-none tracking-tight sm:text-4xl">in</span>}
              {icon === "github" && <GithubIcon className="h-full w-full fill-current" />}
            </span>
          );
          const words = <span className="flex min-w-0 flex-col"><span className={`font-bold lowercase leading-none ${compact ? "text-base sm:text-2xl" : "text-xl sm:text-3xl"}`}>{label}</span><span className={`${compact ? "mt-1 text-xs sm:text-sm" : "mt-2 text-sm"} leading-snug opacity-80`}>{tiles[icon]?.caption || subtitle}</span></span>;
          const common = "group min-w-0 no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none";
          const social = icon === "github" || icon === "linkedin";
          const photo = tiles[icon]?.photo;
          const style = photo ? {
            "--tile-photo": `linear-gradient(#210c4836,#260a5177 40%,#1f0946ed),url("${process.env.NEXT_PUBLIC_PREVIEW_PATH || ""}${photo}")`,
          } as React.CSSProperties : undefined;
          const className = `${common} flex justify-between gap-2 overflow-hidden bg-cover bg-center text-white hover:outline-4 hover:outline-white/80 ${social ? "items-center bg-[#5626a8] p-3 sm:p-4" : compact ? "min-h-28 flex-col-reverse items-start bg-[#47218e] p-3 sm:min-h-36 sm:p-4" : "min-h-36 flex-col-reverse items-end bg-[#49228f] p-4 sm:bg-[#381875] sm:[background-image:var(--tile-photo)] [&>span:first-child]:w-full sm:min-h-[clamp(165px,23vh,220px)] sm:p-5"}`;
          const content = <>{words}<span className="opacity-80 transition-transform group-hover:rotate-[-8deg] motion-reduce:transform-none">{glyph}</span></>;
          return external ? (
            <a key={href} href={href} style={style} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
          ) : (
            <Link key={href} href={href} aria-label={`${label} ${subtitle}`} style={style} className={className}>{content}</Link>
          );
          };
          const socialLinks = links.filter((link) => link.icon === "linkedin" || link.icon === "github");
          const extraIcons = new Set(["random", "feeds", "slashes"]);
          const extraLinks = links.filter((link) => extraIcons.has(link.icon));
          return <>
            {links.filter((link) => link.icon !== "linkedin" && link.icon !== "github" && !extraIcons.has(link.icon)).map((link) => renderLink(link))}
            {extraLinks.length > 0 && <span style={{ gridColumn: "1 / -1" }} className="grid grid-cols-3 gap-3.5 sm:gap-2.5">{extraLinks.map((link) => renderLink(link, true))}</span>}
            <span className="contents">
              {socialLinks.map((link) => renderLink(link))}
            </span>
          </>;
        })()}
      </nav>
      </div>
    </section>
  );
}
// Each boundary keeps its own angle, without skewing the section or its contents.
const sectionEdge = "!pt-[clamp(12px,2.5vw,36px)] before:pointer-events-none before:absolute before:inset-x-0 before:top-[-1px] before:h-[calc(clamp(12px,2.5vw,36px)+1px)] before:content-['']";

function Work() {
  const router = useRouter();
  const chronologicalJobs = chronologicalWorkExperience;
  const readingIdRef = useRef<string | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextSectionTopRef = useRef<number | null>(null);
  const [readingId, setReadingId] = useState<string | null>(null);
  const reading = readingId !== null;
  const [activeIndex, setActiveIndex] = useState(chronologicalJobs.length - 1);
  const [chosenYear, setChosenYear] = useState<number | null>(null);
  // Equal-width slots and symmetric padding put the first snap point at zero.
  // ResizeObserver updates the pitch outside the scroll handler.
  const pitch = useRef(0);
  const lastIndex = useRef(activeIndex);
  const updateActive = (event: React.UIEvent<HTMLDivElement>) => {
    if (!pitch.current || readingIdRef.current !== null) return;
    const index = Math.max(0, Math.min(chronologicalJobs.length,
      Math.round(event.currentTarget.scrollLeft / pitch.current)));
    if (index === lastIndex.current) return;
    lastIndex.current = index;
    setActiveIndex(index);
  };
  const moveTo = useCallback((index: number) => {
    if (index < 0 || index > chronologicalJobs.length || !pitch.current) return;
    carouselRef.current?.scrollTo({ top: 0, left: index * pitch.current, behavior: "instant" });
  }, [chronologicalJobs]);
  const updateWorkUrl = useCallback((id: string | null, replace = false) => {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set("work", id);
      url.hash = "work";
    } else {
      url.searchParams.delete("work");
      if (url.hash === "#work") url.hash = "";
    }
    const href = `${url.pathname.slice(router.basePath.length)}${url.search}${url.hash}`;
    void (replace ? router.replace(href, undefined, { shallow: true, scroll: false }) : router.push(href, undefined, { shallow: true, scroll: false }));
  }, [router]);
  const changeReading = useCallback((next: boolean) => {
    if (!next) {
      document.getElementById("work")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
    const id = next ? workId(chronologicalJobs[lastIndex.current]) : null;
    readingIdRef.current = id;
    setReadingId(id);
    updateWorkUrl(id);
  }, [chronologicalJobs,updateWorkUrl]);
  useEffect(() => {
    if (!router.isReady) return;
    const syncWorkFromUrl = () => {
      const id = new URL(window.location.href).searchParams.get("work");
      const index = chronologicalJobs.findIndex((jobs) => workId(jobs) === id);
      const nextId = index < 0 ? null : id;
      if (nextId === readingIdRef.current) return;
      readingIdRef.current = nextId;
      if (index >= 0) {
        document.getElementById("work")?.scrollIntoView({ block: "start", behavior: "instant" });
        setActiveIndex(index);
        setReadingId(nextId);
      } else {
        setReadingId(null);
      }
    };
    syncWorkFromUrl();
    window.addEventListener("popstate", syncWorkFromUrl);
    router.events.on("routeChangeComplete", syncWorkFromUrl);
    router.events.on("hashChangeComplete", syncWorkFromUrl);
    return () => {
      window.removeEventListener("popstate", syncWorkFromUrl);
      router.events.off("routeChangeComplete", syncWorkFromUrl);
      router.events.off("hashChangeComplete", syncWorkFromUrl);
    };
  }, [router.isReady, router.events]);
  useLayoutEffect(() => {
    if (!reading) {
      const slot = carouselRef.current?.firstElementChild;
      if (!slot) return;
      lastIndex.current = activeIndex;
      pitch.current = slot.getBoundingClientRect().width;
      moveTo(activeIndex);
      const observer = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        if(width && width !== pitch.current) {
          pitch.current = width;
          moveTo(lastIndex.current);
        }
      });
      observer.observe(slot);
      if (nextSectionTopRef.current !== null) {
        const nextSection = document.getElementById("travel");
        if (nextSection) {
          window.scrollBy({ top: nextSection.getBoundingClientRect().top - nextSectionTopRef.current, behavior: "instant" });
        }
        nextSectionTopRef.current = null;
      }
      return () => observer.disconnect();
    }
  }, [reading]);
  useEffect(() => {
    if (!reading) return;
    const startY = window.scrollY;
    const onScroll = () => {
      const end = endRef.current;
      if (end && window.scrollY > startY + 40 && end.getBoundingClientRect().bottom <= 0) {
        nextSectionTopRef.current = document.getElementById("travel")?.getBoundingClientRect().top ?? null;
        readingIdRef.current = null;
        setReadingId(null);
        updateWorkUrl(null, true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reading]);
  useEffect(() => {
    if (reading) return;
    const clearStaleWorkHash = () => {
      if (window.location.hash === "#work" && document.getElementById("travel")!.getBoundingClientRect().top <= 0) {
        updateWorkUrl(null, true);
      }
    };
    window.addEventListener("scroll", clearStaleWorkHash, { passive: true });
    return () => window.removeEventListener("scroll", clearStaleWorkHash);
  }, [reading]);
  const bounds = workYearBounds;
  const firstYear = workFirstYear;
  const lastYear = workLastYear;
  const isWildcard = activeIndex === chronologicalJobs.length;
  const selectedYear = isWildcard ? null : chosenYear !== null && chosenYear >= bounds[activeIndex].start && chosenYear <= bounds[activeIndex].end
    ? chosenYear : activeIndex === 0 || bounds[activeIndex-1].endMonth > bounds[activeIndex].endMonth
      ? bounds[activeIndex].start : bounds[activeIndex].end;
  useEffect(() => {
    const ruler = rulerRef.current;
    if (!ruler || ruler.scrollWidth <= ruler.clientWidth) return;
    const selected = ruler?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (ruler && selected) ruler.scrollTo({ left: selected.offsetLeft + selected.offsetWidth / 2 - ruler.clientWidth / 2, behavior: "instant" });
  }, [selectedYear, reading]);
  const selectYear = (year: number) => {
    setChosenYear(year);
    // Prefer the last new job that year. Among continuing jobs, prefer the longest remaining one.
    const started = bounds.findLastIndex(period => period.start === year);
    const matching = started >= 0 ? started : bounds.reduce((best, period, i) =>
      period.start <= year && year <= period.end && (best < 0 || period.endMonth >= bounds[best].endMonth)
        ? i : best, -1);
    const closest = matching >= 0 ? matching : bounds.reduce((best, period, index) =>
      Math.abs(period.end - year) < Math.abs(bounds[best].end - year) ? index : best, 0);
    moveTo(closest);
  };
  return (
    <Section
      className={`${sectionEdge} before:bg-[#6934c6] before:[clip-path:polygon(0_0,100%_0,100%_65%,0_0)] [&_h2]:!mx-[-5vw] [&_h2]:!px-[calc(5vw+10px)]`}
      color="grey"
      style={{ zIndex: 12 }}
      id="work"
    >
      <h2 className="flex items-center justify-between">
        <span>{settings.workHeading}</span>
        {!reading && <span className="flex gap-3 font-body text-2xl">
          <button aria-label="Previous workplace" disabled={activeIndex===0} onClick={()=>moveTo(activeIndex-1)} className="grid size-11 place-items-center rounded-full border-2 hover:bg-white hover:text-black disabled:opacity-30">←</button>
          <button aria-label="Next workplace" disabled={isWildcard} onClick={()=>moveTo(activeIndex+1)} className="grid size-11 place-items-center rounded-full border-2 hover:bg-white hover:text-black disabled:opacity-30">→</button>
        </span>}
      </h2>

      <div className="relative -mx-[5vw] pt-3">
        {reading ? (
          <>
            <div className="sticky top-[calc(clamp(2.7rem,6vw,4.2rem)+4vw+1rem)] z-20 flex h-0 justify-end pr-[calc(5vw+10px)]">
              <button type="button" onClick={() => {
                if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) changeReading(false);
                else startTransition(() => changeReading(false));
              }} aria-label="Close highlights" className="flex h-11 w-11 items-center justify-center border-2 border-current bg-white text-3xl font-bold leading-none text-[#261a38] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current motion-reduce:transition-none">×</button>
            </div>
            <WorkExperience jobs={chronologicalJobs.find(jobs=>workId(jobs)===readingId)!} offset={0} index={activeIndex} onSelect={moveTo} reading onReadingChange={changeReading} />
            <div ref={endRef} className="h-1" aria-hidden="true" />
          </>
        ) : <>
        <div className="relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-[101] after:h-20 after:bg-gradient-to-t after:from-[#343a40] after:to-transparent">
        <div ref={carouselRef} onScroll={updateActive} role="region" aria-roledescription="carousel" aria-label="Work experience" tabIndex={0}
          onKeyDown={e=>{
            if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
              e.preventDefault();
              moveTo(activeIndex+(e.key==="ArrowLeft"?-1:1));
            }
          }}
          className="relative flex items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory px-[max(1rem,calc((100%-min(34vw,14rem))/2))] pt-8 pb-28 [perspective:1000px] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white">
          {chronologicalJobs.map((jobs, index) => (
            <div key={jobs[0].id} data-work-card style={{ zIndex: index===activeIndex ? 100 : index<activeIndex ? index+1 : chronologicalJobs.length-index+1 }} className="relative flex w-[min(34vw,14rem)] shrink-0 snap-center">
              <WorkExperience jobs={jobs} offset={Math.sign(index - activeIndex)} index={index} onSelect={moveTo} reading={false} onReadingChange={changeReading} />
            </div>
          ))}
          <div data-work-card style={{ zIndex: isWildcard ? 100 : 1 }} className="relative flex w-[min(34vw,14rem)] shrink-0 snap-center">
            <a href={settings.wildcardUrl} target="_blank" rel="noopener noreferrer"
              onClick={(event) => { if (!isWildcard) { event.preventDefault(); moveTo(chronologicalJobs.length); } }}
              style={{ transform: isWildcard ? "none" : "perspective(1000px) rotateY(-55deg) scale(0.9)" }}
              className={`relative ml-[calc((min(34vw,14rem)-min(70vw,30rem))/2)] flex w-[min(70vw,30rem)] shrink-0 flex-col justify-between bg-[#ffdf5d] p-5 text-[#261a38] no-underline shadow-[0_12px_35px_rgba(0,0,0,0.6)] origin-center transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:p-8 motion-reduce:transition-none ${isWildcard ? "" : "brightness-75 saturate-[.6]"} hover:brightness-100 hover:saturate-100 focus-visible:brightness-100 focus-visible:saturate-100`}>
              <span aria-hidden="true" className="flex justify-between font-body text-[clamp(7rem,20vw,12rem)] font-extrabold leading-none">?<span className="text-[.55em]">↗</span></span>
              <span><span className="block font-body text-2xl font-extrabold">{settings.wildcardTitle}</span><span className="mt-2 block font-display text-lg sm:text-xl">{settings.wildcardText}</span></span>
            </a>
          </div>
        </div>
        </div>
        <div className="mx-auto max-w-6xl px-[5vw]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-white/20 pb-3">
            <p className="m-0 font-display text-xl leading-tight sm:text-2xl">{isWildcard ? settings.wildcardTitle : chronologicalJobs[activeIndex][0].company} {selectedYear !== null && <span className="font-utility text-sm text-white/70">/ {selectedYear}</span>}</p>
            <p className="m-0 font-utility text-xs uppercase tracking-wide text-white/70">{settings.carouselHint}</p>
          </div>
          <div ref={rulerRef} className="overflow-x-auto overflow-y-hidden pb-3 [scrollbar-width:thin]" aria-label="Work timeline">
            <div className="relative flex min-w-[42rem] border-t-2 border-white/70 pt-0">
              {Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index).map((year) => (
                <button key={year} type="button" onClick={() => selectYear(year)} aria-label={`Show work from ${year}`} aria-pressed={year === selectedYear}
                  className={`group relative flex min-h-14 flex-1 flex-col items-center pt-4 text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white ${year === selectedYear ? "font-bold text-[#ffdf5d]" : "text-white/65 hover:text-white"}`}>
                  <span aria-hidden="true" className={`absolute top-0 left-1/2 h-3 w-px -translate-x-1/2 ${year === selectedYear ? "h-4 w-1 bg-[#ffdf5d]" : "bg-white/70"}`} />
                  <span aria-hidden="true" className="absolute top-0 left-1/4 h-1.5 w-px bg-white/40" />
                  <span aria-hidden="true" className="absolute top-0 left-3/4 h-1.5 w-px bg-white/40" />
                  {year}
                </button>
              ))}
            </div>
          </div>
        </div>
        </>}
        <div className="mt-6 px-[5vw] pb-10 text-center font-display text-xl italic text-white/80 sm:text-2xl">
          And much more, meet up for a &#9749; coffee if my work interests you
        </div>
      </div>
    </Section>
  );
}

const workCardThemes: Record<string, string> = {
  udaan: "bg-[#df1e3a]",
  "swiggy-sde3": "bg-[#fc8019] text-slate-950",
  "swiggy-sde2": "bg-[#fc8019] text-slate-950",
  housing: "bg-[#6d28d9]",
  samsung: "bg-[#1428a0]",
  "samsung-trainee": "bg-[#1428a0]",
  refiral: "bg-teal-600",
};
const defaultWorkCardTheme = "bg-[#673ab7]";
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parseMonth = (value: string) => {
  const [month, year] = value.split(" ");
  const monthIndex = monthNames.indexOf(month);
  return monthIndex < 0 || !/^\d{4}$/.test(year ?? "") ? null : Number(year) * 12 + monthIndex;
};

const formatEmploymentLength = (duration: string) => {
  const [start, end] = duration.split(/\s[-–]\s/);
  const startMonth = parseMonth(start);
  const now = new Date();
  const endMonth = end === "Present" ? now.getFullYear() * 12 + now.getMonth() : parseMonth(end ?? "");
  if (startMonth === null || endMonth === null) return null;
  const totalMonths = Math.max(0, endMonth - startMonth);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  return (
    [years && `${years}y`, months && `${months}m`].filter(Boolean).join(" ") ||
    "0m"
  );
};

const workHighlightClasses = "[&_mark]:[box-decoration-break:clone] [&_mark]:bg-transparent [&_mark]:[background-image:linear-gradient(177deg,transparent_0%,transparent_7%,#ffdf5d_8%,#ffdf5d_92%,transparent_93%)] [&_mark]:px-1 [&_mark]:font-bold [&_mark]:text-[#261a38]";

const WorkExperience = React.memo(function WorkExperience({ jobs, offset, index, onSelect, reading, onReadingChange }: { jobs: (typeof workExperience)[number][]; offset: number; index:number; onSelect: (index:number) => void; reading: boolean; onReadingChange: (reading: boolean) => void }) {
  const job = jobs[0];
  const isGrouped = jobs.length > 1;
  const rolesInChronologicalOrder = isGrouped ? [...jobs].reverse() : jobs;
  const roleProgression = isGrouped
    ? rolesInChronologicalOrder.map((role) => role.position)
    : (job.roleProgression?.length ? job.roleProgression : [job.position]);
  const toggleDetails = () => {
    const update = () => onReadingChange(!reading);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) update();
    else startTransition(update);
  };
  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const hasTextSelection = window.getSelection()?.type === "Range";
    if (
      event.defaultPrevented ||
      hasTextSelection ||
      (event.target as Element).closest("a, button")
    )
      return;
    toggleDetails();
  };
  const isExpanded = reading;
  const achievements = jobs.flatMap((role) => role.achievements ?? []);
  const management = job.id === "udaan" ? job.descriptions.filter((description) => description.title === "Management") : [];
  const hasLongAchievements = achievements.some((achievement) => achievement.length > 180);
  const contentId = `work-experience-${job.id}`;
  const theme = workCardThemes[job.id] ?? defaultWorkCardTheme;
  const combinedDuration = isGrouped
    ? `${jobs[jobs.length - 1].duration.split(" - ")[0]} - ${job.duration.split(" - ")[1]}`
    : job.duration;
  const employmentLength = formatEmploymentLength(combinedDuration);

  const shared = (name: string, children: React.ReactNode) =>
    <ViewTransition name={offset===0 ? `work-${name}` : undefined}
      default={offset===0 ? "auto" : "none"}>{children}</ViewTransition>;
  const card = (
    <article
      onClickCapture={(event) => {
        if (offset !== 0) {
          event.preventDefault();
          event.stopPropagation();
          onSelect(index);
        }
      }}
      onClick={reading ? undefined : handleCardClick}
      style={{
        transform: offset === 0 ? "none" : `perspective(1000px) rotateY(${offset < 0 ? 55 : -55}deg) scale(0.9)`,
      }}
      className={`relative p-5 ${reading ? "w-full cursor-auto" : "flex flex-col cursor-pointer"} ${reading ? "" : "ml-[calc((min(34vw,14rem)-min(70vw,30rem))/2)] w-[min(70vw,30rem)] shrink-0"} shadow-[0_12px_35px_rgba(0,0,0,0.6)] origin-center transition-transform duration-200 sm:p-8 motion-reduce:transition-none ${reading ? "!px-[calc(5vw+10px)] py-8 sm:py-12 lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-12" : ""} ${offset === 0 ? "" : "brightness-75 saturate-[.6]"} ${theme} ${reading ? "" : "hover:brightness-100 hover:saturate-100 focus-within:brightness-100 focus-within:saturate-100"}`}
    >
      {/* Reflect only the visible footer. Full-card box-reflect repaints on vertical scroll. */}
      {!reading && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[calc(100%+4px)] flex h-28 scale-y-[-1] items-end bg-inherit p-5 opacity-25 sm:p-8">
        <span className="flex min-h-11 items-center border-2 border-[#261a38] bg-[#ffdf5d] px-4 py-2 font-body text-base font-extrabold text-[#261a38] shadow-[4px_4px_0_#261a38]">Read highlights ↓</span>
      </div>}
      <div className={reading ? `mx-auto w-full max-w-5xl ${hasLongAchievements ? "" : management.length ? "lg:[@media(min-height:1100px)]:sticky lg:[@media(min-height:1100px)]:top-[calc(clamp(2.7rem,6vw,4.2rem)+4vw+1rem)]" : "lg:sticky lg:top-[calc(clamp(2.7rem,6vw,4.2rem)+4vw+1rem)]"}` : "flex flex-1 flex-col"}>
        <h3 className={reading ? "m-0 pr-14" : "m-0"}>
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={contentId}
            onClick={toggleDetails}
            className={`cursor-pointer font-body text-left font-extrabold leading-tight tracking-[-0.03em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${reading ? "text-[clamp(2.25rem,5vw,4rem)]" : "text-[clamp(1.45rem,3vw,2.4rem)]"}`}
          >
              {shared("company", <span className="block">{job.company}</span>)}

              {shared("role", <span className={`mt-3 block font-body font-medium normal-case ${reading ? "text-lg sm:text-2xl" : "text-base sm:text-lg"}`}>
                {roleProgression.join(" → ")}
              </span>)}

          </button>
        </h3>
        {shared("meta", <div className="mt-4 flex flex-wrap items-start gap-2 font-body text-sm font-semibold">
          <span className="bg-black/15 px-3 py-1.5">
            {combinedDuration}{" "}
            {employmentLength && <span className="block sm:inline">({employmentLength})</span>}
          </span>
          <a
            href={job.companyUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Visit ${job.company}'s website`}
            className="bg-white/20 px-3 py-1.5 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            Website ↗
          </a>
        </div>)}

        <div className={reading ? "mt-8 flex flex-col items-start gap-5 border-t border-current/30 pt-6" : "mt-6 flex flex-1 flex-col items-start gap-3"}>
          {shared("action", <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={contentId}
            onClick={toggleDetails}
            className={`flex min-h-11 shrink-0 items-center gap-3 border-2 border-[#261a38] bg-[#ffdf5d] px-4 py-2 font-body text-base font-extrabold text-[#261a38] shadow-[4px_4px_0_#261a38] transition-[transform,box-shadow] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#261a38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current motion-reduce:transition-none ${reading ? "" : "order-2 mt-auto"}`}
          >
            {isExpanded ? "Hide highlights ↑" : "Read highlights ↓"}
          </button>)}
          {shared("summary", <p className={`m-0 flex-1 font-display leading-relaxed normal-case ${reading ? "max-w-3xl text-lg font-medium sm:text-2xl" : "order-1 text-base sm:text-xl"}`}>
            {isGrouped
              ? (job.groupSummary || rolesInChronologicalOrder.map((role) => role.summary).join(" "))
              : job.summary}
          </p>)}

        </div>
        {reading && management.map((section) => (
          <ViewTransition key={section.title} name={`work-management-${section.title.replace(/[^a-z0-9]/gi, "-")}`}>
          <section className={`mt-8 border-t border-current/30 pt-6 ${workHighlightClasses}`}>
            <h4 className="mb-4 font-display text-2xl font-semibold leading-tight sm:text-3xl">{section.title}</h4>
            <ul className="list-disc space-y-3 pl-6 text-base leading-relaxed sm:text-lg marker:opacity-70">
              {section.items.map((item, index) => (
                <li key={index}><RichText>{item}</RichText></li>
              ))}
            </ul>
          </section>
          </ViewTransition>
        ))}
        {reading && achievements.length > 0 && (
          <ViewTransition name="work-achievements"><section className={`mt-8 border-t border-current/30 pt-6 ${workHighlightClasses}`}>
            <h4 className="mb-4 font-display text-2xl font-semibold leading-tight sm:text-3xl">Major Achievements</h4>
            <ul className="list-disc space-y-3 pl-6 text-base leading-relaxed sm:text-lg marker:opacity-70">
              {achievements.map((achievement, index) => (
                <li key={index}><RichText>{achievement}</RichText></li>
              ))}
            </ul>
          </section></ViewTransition>
        )}
      </div>
      {isExpanded && (
        <ViewTransition name="work-details">
        <div id={contentId} className="mx-auto mt-12 w-full max-w-5xl border-t-2 border-current/30 pt-8 lg:mt-0 lg:border-t-0 lg:border-l-2 lg:pl-10 lg:pt-14">
          {jobs.map((role, index) => (
            <section key={role.id} className={index ? "mt-12 border-t-2 border-current/30 pt-10" : ""}>
              {isGrouped && (
                <h4 className="mb-6 font-body text-2xl font-bold sm:text-3xl">
                  {role.position}
                </h4>
              )}
              <WorkDetails job={role} />
            </section>
          ))}
        </div>
        </ViewTransition>
      )}
    </article>
  );
  return <ViewTransition name={`work-tile-${job.id}`} default={offset === 0 ? "auto" : "none"} enter="none" exit="none">{card}</ViewTransition>;
});

function WorkDetails({ job }: { job: (typeof workExperience)[number] }) {
  return (
    <dl className={`grid gap-x-8 gap-y-3 font-body text-base leading-relaxed sm:text-lg ${workHighlightClasses} [&>dt]:self-start [&>dt]:py-1 [&>dd]:mb-6 [&>dd]:min-w-0 [&>dd]:py-1`}>
      {job.team && (
        <>
          <dt className="text-xs font-bold uppercase tracking-wider opacity-75">Team</dt>
          <dd><RichText>{job.team}</RichText></dd>
        </>
      )}
      {job.descriptions.filter((desc) => job.id !== "udaan" || desc.title !== "Management").map((desc, index) => (
        <React.Fragment key={index}>
          <dt className="border-t border-current/30 pt-6 font-display text-2xl font-semibold leading-tight first:border-t-0 first:pt-0 sm:text-3xl">{desc.title}</dt>
          <dd>
            {desc.title === "Description" &&
            desc.items.length === 1 ? (
              <div><RichText>{desc.items[0]}</RichText></div>
            ) : (
              <>
                <ul className="list-disc space-y-3 pl-6 marker:opacity-70">
                  {desc.items.map((item, itemIndex) => (
                    <li key={itemIndex}><RichText>{item}</RichText></li>
                  ))}
                </ul>
              </>
            )}
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function Travel() {
  const [stamp, setStamp] = useState(0);
  const destination = travelDestinations[stamp];
  const covers: Record<string,number> = {"sri-lanka":15,bali:1,"south-korea":7};
  const focus: Record<string,string> = {ireland:"50% 3%",taiwan:"50% 39%"};
  const cover = (index:number) => {
    const photos = travelDestinations[index].images;
    return photos[covers[travelDestinations[index].albumId] ?? 0] || photos[0];
  };
  const [shownCard, setShownCard] = useState<(typeof travelDestinations)[number] | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shownCard) return;
    const trigger = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? []);
      if (!controls.length) { event.preventDefault(); return; }
      const current = controls.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && current <= 0) { event.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!event.shiftKey && (current === -1 || current === controls.length - 1)) { event.preventDefault(); controls[0].focus(); }
    };
    document.addEventListener("keydown", trapFocus);
    return () => { document.removeEventListener("keydown", trapFocus); trigger?.focus(); };
  }, [shownCard]);

  useEffect(() => {
    const onEscapePress = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShownCard(null);
      }
    };
    window.addEventListener("keydown", onEscapePress);
    return () => {
      window.removeEventListener("keydown", onEscapePress);
    };
  }, []);

  const travelYear = (trip: typeof destination) => trip.description.match(/\d{4}/g)?.at(-1) || "";
  // Keep neighbouring year labels apart while the dots stay at the map coordinates.
  const offsets: Record<string, [number,number]> = {
    ireland: [-36,-13], uk:[31,12], "sri-lanka":[18,25], "maldives-2023":[-36,5],
    taiwan:[31,2], thailand:[-25,-22], malaysia:[38,4], bali:[23,23], "south-korea":[17,-21],
  };
  const markers = travelDestinations.map((destination, index) => {
    const position = mapPosition(destination);
    const [dx,dy] = offsets[destination.albumId] || [0,0];

    return (
      <div
        key={destination.name}
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black focus-within:z-10 hover:z-10"
        style={{left:`${position.x}%`,top:`${position.y}%`}}>
        <svg aria-hidden="true" width="8" height="8" className="absolute overflow-visible"><line x1="4" y1="4" x2={4+dx} y2={4+dy} stroke="black"/></svg>
        <button style={{left:4+dx,top:4+dy}} title={`${destination.name} · ${destination.description.split("\n")[0]}`}
          className={`absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 font-utility text-[11px] leading-4 font-bold hover:underline ${stamp===index?"bg-[#a4134c] text-white":"bg-black text-[#fff4bf]"}`}
          onMouseEnter={()=>setStamp(index)} onFocus={()=>setStamp(index)}
          aria-label={`Show photos from ${destination.name}`}
          onClick={(e) => {
            e.stopPropagation();
            setShownCard(destination);
          }}
        >
          {travelYear(destination)}
        </button>
      </div>
    );
  });

  return (
    <Section
      className={`${sectionEdge} before:bg-[#343a40] before:[clip-path:polygon(0_0,100%_0,0_100%)] select-none`}
      color="yellow"
      style={{ zIndex: 11 }}
      id="travel"
    >
      <h2>{settings.travelHeading}</h2>

      <div className="mx-auto mb-8 grid max-w-[1340px] items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div className="min-w-0">
          <p className="max-w-2xl font-display text-xl leading-snug sm:text-2xl lg:text-[clamp(1.6rem,2.15vw,2.25rem)] [&_a]:decoration-2"><RichText>{settings.travelIntro}</RichText></p>
          <div className="relative mt-6 hidden overflow-hidden sm:block lg:max-h-[max(370px,30vw)]">
            <div className="relative ml-[-58%] w-[165%] lg:-mt-[4vw]">
              <img src="/assets/map.png" alt="Map of travel destinations" className="w-full grayscale brightness-150"/>
              {markers}
            </div>
          </div>
        </div>
        <div className="relative isolate hidden min-w-0 p-4 before:absolute before:inset-0 before:-z-10 before:rotate-[2deg] before:bg-[#fff9e6] sm:block lg:p-6">
          <button className="block w-full" aria-label={`Browse ${destination.name} photos`} onClick={()=>setShownCard(destination)}>
            <img src={cover(stamp)} style={{objectPosition:focus[destination.albumId]}} alt={destination.name} loading="lazy" className="aspect-[3/2] w-full object-cover"/>
          </button>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 font-display text-4xl tracking-tight lg:text-6xl">{destination.name}</h3>
            <span className="rotate-[-5deg] border-y-2 border-dashed border-[#b11a4c] py-1 font-utility text-sm uppercase text-[#b11a4c]">{destination.description.split("\n")[0]}</span>
          </div>
          <p className="mt-2 text-base">{destination.description.split("•").pop()}</p>
          <div className="mt-4 flex items-center justify-between">
            <Link className="text-base font-bold" href={`/images/${destination.albumId}/`}>Full album ↗</Link>
            <div className="flex gap-3 text-2xl">
              {[-1,1].map(step=><button key={step} className="size-10 bg-black text-white" aria-label={step<0?"Previous destination":"Next destination"} onClick={()=>setStamp((stamp+step+travelDestinations.length)%travelDestinations.length)}>{step<0?"←":"→"}</button>)}
            </div>
          </div>
        </div>
      </div>

      {shownCard && createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" onClick={() => setShownCard(null)}>
          <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Photos from ${shownCard.name}`} className="w-[min(34rem,calc(100vw-10rem))] outline-none" onClick={(event) => event.stopPropagation()}>
            <PopOver key={shownCard.name} destination={shownCard} />
          </div>
        </div>, document.body,
      )}

      <div className="hidden max-sm:flex flex-col gap-5 mx-auto mr-2 mb-2">
        {travelDestinations.map((destination, index) => (
          <div
            className="relative isolate text-left text-black p-3 before:absolute before:inset-0 before:-z-10 before:rotate-[-1deg] before:bg-[#fff2bd] before:content-['']"
            key={destination.name}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 font-display text-4xl tracking-tight">{destination.name}</h3>
              <span className="-rotate-3 border-y border-dashed border-[#b11a4c] py-1 font-utility text-xs uppercase text-[#b11a4c]">{travelYear(destination)}</span>
            </div>
            <ImageGallery
              destination={destination.name}
              albumId={destination.albumId}
              images={[cover(index), ...destination.images.filter(photo=>photo!==cover(index))]}
              priority={index === 0}
            />
            <p className="text-base leading-snug">{destination.description.split("•").pop()}</p>
            <Link href={`/images/${destination.albumId}/`} className="mt-3 inline-block bg-black px-3 py-2 text-base font-semibold text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
              View all <span className="sr-only">photos from {destination.name}</span>
            </Link>
          </div>
        ))}
      </div>

      <div className="travel-map mx-auto hidden max-w-[1340px] gap-4 px-1 pt-4 pb-14 sm:grid sm:grid-cols-3 lg:grid-cols-5">
        {travelDestinations.map((trip,i)=>
          <button key={trip.name} aria-label={`${trip.name} photos`} onFocus={()=>setStamp(i)} onMouseEnter={()=>setStamp(i)}
            onClick={()=>{setStamp(i);setShownCard(trip)}} aria-pressed={i===stamp}
            className="relative min-w-0 bg-[#fff2bd] p-2 text-left text-sm leading-tight font-bold transition-transform odd:rotate-[-1deg] even:rotate-[1deg] aria-pressed:-translate-y-2 aria-pressed:rotate-0 aria-pressed:bg-white motion-reduce:transition-none">
            <img loading="lazy" src={cover(i)} style={{objectPosition:focus[trip.albumId]}} alt="" className="mb-3 aspect-[3/2] w-full object-cover"/>
            <span className="flex flex-wrap justify-between gap-1 pb-1">{trip.name}<span className="font-utility text-xs">{travelYear(trip)}</span></span>
          </button>)}
      </div>
    </Section>
  );
}

function Education() {
  const linkStyle = "underline decoration-2 underline-offset-4 hover:text-yellow-200 focus-visible:outline-2 focus-visible:outline-offset-4";
  const highlightedLinkStyle = "[box-decoration-break:clone] bg-[linear-gradient(177deg,transparent_0%,transparent_7%,#ffdf5d_8%,#ffdf5d_92%,transparent_93%)] px-1 font-bold text-[#261a38] underline decoration-2 underline-offset-2 hover:text-[#261a38] focus-visible:outline-2 focus-visible:outline-offset-4";
  return (
    <Section className={`${sectionEdge} before:bg-[#ffc107] before:[clip-path:polygon(0_0,100%_0,100%_100%,0_25%)]`} color="pink" style={{ zIndex: 11 }} id="education">
      <h2>{settings.educationHeading}</h2>
      <div className="mx-auto max-w-[1320px] pt-4 pb-14 md:pb-20 [&_a]:transition-colors">
        {education.map((school, index) => (
          <article key={school.name} className="relative isolate grid bg-[#81133f] [&+article]:mt-16 lg:[&+article]:mt-24 lg:grid-cols-[.91fr_1.09fr]">
            <div className="relative px-6 py-8 sm:px-12 lg:py-12">
              <span className="mb-4 inline-block font-utility text-base text-[#ffdf5d]">{school.subtitle.match(/\d{4}–\d{4}/)?.[0]}</span>
              <h3 className={`m-0 whitespace-pre-line font-display font-medium tracking-[-0.05em] ${index === 0 ? "text-[clamp(4.5rem,9vw,8rem)] leading-none" : "text-[clamp(2.8rem,6vw,5rem)] leading-[1.05]"}`}>{school.name}<span aria-hidden="true">.</span></h3>
              <p className="mt-4 max-w-md whitespace-pre-line text-lg font-bold leading-snug">{school.subtitle.replace(/( · )?\d{4}–\d{4}( · )?/, "")}</p>
              <button onClick={()=>document.getElementById(`memory-${index}`)?.scrollIntoView()} className="mt-4 inline-block text-base text-[#ffdf5d] underline lg:hidden">Read my memories ↓</button>
              <div className="mt-8 max-w-xl space-y-4 text-base leading-relaxed [&_a]:[box-decoration-break:clone] [&_a]:bg-[linear-gradient(177deg,transparent_0%,transparent_7%,#ffdf5d_8%,#ffdf5d_92%,transparent_93%)] [&_a]:px-1 [&_a]:font-bold [&_a]:text-[#261a38] [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-2 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4">
                {school.facts.map((fact, i) => <p key={i}><RichText>{fact}</RichText></p>)}
              </div>
              <a className={`${highlightedLinkStyle} mt-7 inline-block text-base`} href={school.website} target="_blank" rel="noopener noreferrer">{school.websiteLabel}</a>
            </div>
            <blockquote id={`memory-${index}`} className="relative isolate m-0 scroll-mt-24 bg-[#fff8e4] px-7 py-12 font-display text-[clamp(1.18rem,1.55vw,1.5rem)] leading-[1.55] text-[#253462] before:absolute before:inset-0 before:-z-10 before:rotate-[1.1deg] before:bg-[#fff8e4] sm:px-14 lg:px-16">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(transparent_0,transparent_calc(1.55em-1px),#597da32c_calc(1.55em-1px),#597da32c_1.55em)] [background-position:0_3rem]"/>
              <span aria-hidden="true" className="absolute inset-y-0 left-4 border-l border-red-300 sm:left-10"/>
              <span aria-hidden="true" className="absolute -top-3 right-6 rotate-3 bg-[#ffdf5d] px-5 py-1 font-utility text-sm text-[#631235]">{school.name.split("\n")[0]}</span>
              <span aria-hidden="true" className="absolute inset-y-8 -left-4 hidden flex-col justify-around lg:flex">
                {Array.from({length:11},(_,i)=><i key={i} className="h-2.5 w-8 rounded-full border border-black/40 bg-gradient-to-b from-gray-400 via-white to-gray-600 shadow-sm"/>)}
              </span>
              <div className="space-y-[1.55em] first-letter:font-bold [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:hover]:text-[#c2185b] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4">{school.story.map((paragraph, i) => <p key={i}><RichText>{paragraph}</RichText></p>)}</div>
            </blockquote>
          </article>
        ))}
        <p className="mt-7 text-right text-base"><a className={`${linkStyle} font-bold`} href={settings.resumeUrl} target="_blank" rel="noopener noreferrer">{settings.resumeLabel}</a></p>
      </div>
    </Section>
  );
}
function Talks() {
  const palette = ["bg-[#f3e3c4]", "bg-[#d4e2cf]", "bg-[#efd3c9]", "bg-[#ded8e8]"];
  return (
    <Section className={`${sectionEdge} before:bg-[#c2185b] before:[clip-path:polygon(0_0,100%_0,0_75%)]`} color="green" style={{ zIndex: 13 }} id="talks">
      <h2>{settings.talksHeading}</h2>
      <div className="mx-auto grid max-w-[1400px] gap-7 pt-4 pb-20 sm:grid-cols-2 lg:grid-cols-12">
        {talks.map((talk,i)=>{
          const size = i===0 ? "lg:col-span-7" : i===1 ? "lg:col-span-5" : i<5 ? "lg:col-span-4" : "lg:col-span-6";
          return <article key={talk.title} className={`relative isolate flex min-w-0 flex-col text-[#163f26] before:absolute before:inset-0 before:-z-10 before:translate-y-2 before:bg-[#123b22] odd:before:-rotate-1 even:before:rotate-1 ${size}`}>
            <a href={talk.video || talk.link} target="_blank" rel="noopener noreferrer" aria-label={`${talk.video?"Watch":talk.linkLabel} ${talk.title}`}
              className={`group relative block aspect-video overflow-hidden bg-[#153d25] ${i<2?"lg:aspect-auto lg:h-[clamp(17rem,25vw,24rem)]":""}`}>
              <TalkArtwork talk={talk}/>
              {talk.video && <span aria-hidden="true" className="absolute right-4 bottom-4 grid size-12 place-items-center bg-[#ffdf5d] text-2xl text-[#163f26] transition-transform group-hover:scale-110 motion-reduce:transition-none">▶</span>}
            </a>
            <div className={`flex flex-1 flex-col gap-4 p-5 lg:p-7 ${palette[i%4]}`}>
              <p className="font-utility text-sm uppercase tracking-wide">{talk.event}</p>
              <h3 className={`m-0 mb-auto font-body leading-[1.04] font-extrabold tracking-[-.045em] [overflow-wrap:anywhere] ${i===0?"text-4xl lg:text-6xl":"text-3xl lg:text-[clamp(2rem,2.7vw,3rem)]"}`}>{talk.title}</h3>
              <div className="flex flex-wrap items-center gap-4 border-t-2 border-dashed border-current/40 pt-4 text-base font-bold">
                {talk.video && <a className="bg-[#163f26] px-3 py-2 text-white no-underline" href={talk.video} target="_blank" rel="noopener noreferrer">Watch ↗</a>}
                <a href={talk.link} target="_blank" rel="noopener noreferrer">{talk.linkLabel} ↗</a>
                {talk.eventLink!==talk.video && <a href={talk.eventLink} target="_blank" rel="noopener noreferrer">Event ↗</a>}
              </div>
            </div>
          </article>;
        })}
      </div>
    </Section>
  );
}

function TalkArtwork({talk}: {talk:(typeof talks)[number]}) {
  const [failed,setFailed] = useState(false);
  if(failed) return <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,#163f26_0_15px,#215434_15px_30px)] font-display text-[clamp(2rem,5vw,6rem)] text-[#ffdf5d]">❝　❞</span>;
  return <img loading="lazy" src={talk.image} alt="" onError={()=>setFailed(true)} className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"/>;
}

function Social({tiles}:StartTiles) {
  const [copied,setCopied] = useState(false);
  const [failed,setFailed] = useState(false);
  async function copySite() {
    try {
      await navigator.clipboard.writeText("https://bogas04.fyi/");
      setFailed(false);
      setCopied(true);
      setTimeout(()=>setCopied(false),2000);
    } catch {setFailed(true)}
  }
  const profiles = heroLinks.filter(link=>["linkedin","github"].includes(link.icon));
  const links = [...socialLinks, ...profiles.map(link=>({url:link.href,title:link.label}))];
  return (
    <Section className={`${sectionEdge} before:bg-[#2e7d32] before:[clip-path:polygon(0_0,100%_0,100%_80%,0_10%)]`} color="blue" style={{ zIndex: 13 }} id="social">
      <h2>{settings.socialHeading}</h2>
      <div className="mx-auto grid max-w-[1160px] items-center gap-12 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-24 lg:py-24">
        <div className="lg:order-2">
          <h3 className="mb-2 font-display text-[clamp(3rem,5vw,5.5rem)] leading-tight tracking-[-.05em]">divjot singh</h3>
          <p className="text-xl font-light text-white/80">@bogas04</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href="https://bogas04.fyi/" className="text-lg no-underline hover:underline">https://bogas04.fyi/</a>
            <button onClick={copySite} aria-label="Copy website URL" title="Copy website URL" className="flex items-center gap-2 border border-white/70 px-3 py-2 text-sm font-bold hover:bg-white hover:text-[#283880]">
              <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>
              <span aria-live="polite">{copied?"Copied!":"Copy"}</span>
            </button>
          </div>
          {failed && <p role="status" className="mt-2 text-sm">Select the URL above to copy it manually.</p>}
        </div>
        <nav aria-label="Social links" className="grid grid-cols-2 gap-2 font-body text-lg leading-tight sm:text-2xl">
          <Link href="/now/" className="col-span-2 flex min-h-28 items-center gap-5 bg-[#24358b] p-4 no-underline hover:bg-[#182970]">
            <img src={settings.profileImage} loading="lazy" alt="" className="size-20 object-cover sm:size-24"/>
            <span className="flex flex-col gap-2"><span className="text-sm text-white/80">what’s new</span>{tiles.now?.caption || "my scrapbook"}</span>
          </Link>
          {links.map(({title,url})=>
            <a key={url} href={url} target={/^https?:|^\/\//.test(url)?"_blank":undefined} rel="noopener noreferrer" className="flex min-h-24 items-end justify-between gap-2 bg-[#31449e] p-4 no-underline hover:bg-[#192b7a]">
              {title}<span aria-hidden="true" className="text-base text-white/70">↗</span>
            </a>)}
        </nav>
      </div>
      <footer className="mx-auto flex max-w-[1320px] items-center justify-between border-t border-white/50 py-6 text-base">
        <Link href="/feeds/">Follow via RSS or Atom</Link>
        <span aria-hidden="true" className="text-4xl">🤷‍♂️</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </Section>
  );
}

// The artwork is not equirectangular. Coordinates measured on its 2000 × 1054 rendering.
const mapAnchors: Record<string, [number,number]> = {
  ireland:[966,321], uk:[991,334], "sri-lanka":[1448,612], "maldives-2023":[1407,634],
  taiwan:[1675,513], thailand:[1551,568], malaysia:[1563,626], bali:[1639,694], "south-korea":[1707,435],
};

function mapPosition({albumId,lat,lng}: (typeof travelDestinations)[number]) {
  const point = mapAnchors[albumId];
  if(point) return {x:point[0]/20,y:point[1]/10.54};
  return {x:((lng+180)/360)*100,y:((90-lat)/180)*100+10};
}

const companyGroupKey = (id: string) => {
  if (id.startsWith("swiggy-")) return "swiggy";
  if (id === "samsung" || id.startsWith("samsung-")) return "samsung";
  return null;
};

const workId = (jobs: (typeof workExperience)[number][]) =>
  companyGroupKey(jobs[0].id) ?? jobs[0].id;

const groupedWorkExperience = workExperience.reduce<
  Array<(typeof workExperience)[number][]>
>((groups, job) => {
  const groupKey = companyGroupKey(job.id);
  if (groupKey) {
    const companyRoles = groups.find(
      (group) => companyGroupKey(group[0].id) === groupKey,
    );
    if (companyRoles) {
      companyRoles.push(job);
      return groups;
    }
  }

  groups.push([job]);
  return groups;
}, []);

const startOfGroup = (jobs: typeof workExperience) =>
  parseMonth(jobs[jobs.length - 1].duration.split(" - ")[0]) ?? 0;

const chronologicalWorkExperience = [...groupedWorkExperience].sort(
  (a, b) => startOfGroup(a) - startOfGroup(b),
);
const workYearBounds = chronologicalWorkExperience.map((jobs) => {
  const start = jobs[jobs.length - 1].duration.split(" - ")[0];
  const end = jobs[0].duration.split(" - ")[1];
  return {
    start: Number(start.slice(-4)),
    endMonth: end === "Present" ? Infinity : parseMonth(end) ?? 0,
    end: end === "Present" ? new Date().getFullYear() : Number(end.slice(-4)),
  };
});
const workFirstYear = Math.min(...workYearBounds.map((period) => period.start));
const workLastYear = Math.max(...workYearBounds.map((period) => period.end));






function ImageGallery({
  destination,
  albumId,
  images,
  priority = false,
}: {
  destination: string;
  albumId: string;
  images: string[];
  priority?: boolean;
}) {
  // image carousel using css, overflow, scroll snap, mobile friendly
  return (
    <div className="image-gallery flex snap-x snap-mandatory overflow-x-auto gap-2 pb-2 mb-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {images.map((image, index) => (
        <Link
          prefetch={false}
          href={`/images/${encodeURIComponent(albumId)}/${encodeURIComponent(
            image.split("/").pop()!.replace(/\.[^.]+$/, ""),
          )}`}
          key={image}
          className="h-[min(53vw,20rem)] shrink-0 cursor-pointer [scroll-snap-align:start] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          aria-label={`View photo ${index + 1} from ${destination}`}
        >
          <img
            src={image}
            alt={`${destination}, photo ${index + 1}`}
            className="block h-full w-auto max-w-[78vw] border border-white/20 object-cover"
            loading={priority && index === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        </Link>
      ))}
    </div>
  );
}
function PopOver({
  destination,
}: {
  destination: (typeof travelDestinations)[0];
}) {
  const [rotateBy, setRotateBy] = useState(0);
  const [highlightedSide, setHighlightedSide] = useState<"previous" | "next" | null>(null);
  const [pendingDirection, setPendingDirection] = useState<
    "previous" | "next" | null
  >(null);
  const [preparingDirection, setPreparingDirection] = useState<
    "previous" | "next" | null
  >(null);
  const imageReadyPromises = useRef(new Map<string, Promise<void>>());
  const activeImageIndex = rotateBy % destination.images.length;
  const activeImage = destination.images[activeImageIndex];
  const getImageIndex = useCallback(
    (direction: "previous" | "next") =>
      (activeImageIndex +
        (direction === "next" ? 1 : -1) +
        destination.images.length) %
      destination.images.length,
    [activeImageIndex, destination.images.length],
  );
  const preloadImage = useCallback((source: string) => {
    const existingPromise = imageReadyPromises.current.get(source);
    if (existingPromise) return existingPromise;

    const readyPromise = new Promise<void>((resolve) => {
      const image = new Image();
      const finishLoading = () => {
        if (typeof image.decode === "function") {
          image
            .decode()
            .catch(() => {})
            .then(resolve);
          return;
        }
        resolve();
      };

      image.onload = finishLoading;
      image.onerror = () => resolve();
      image.src = source;
      if (image.complete) finishLoading();
    });

    imageReadyPromises.current.set(source, readyPromise);
    return readyPromise;
  }, []);

  useEffect(() => {
    void preloadImage(destination.images[getImageIndex("previous")]);
    void preloadImage(destination.images[getImageIndex("next")]);
  }, [destination.images, getImageIndex, preloadImage]);

  const polaroidImages = (["previous", "next"] as const).map((direction) =>
    destination.images[getImageIndex(direction)],
  );
  const incomingImage = pendingDirection
    ? destination.images[getImageIndex(pendingDirection)]
    : null;
  const backgroundTransforms = [
    "translateX(-50%) translate(-10%, 4%) rotate(-6deg)",
    "translateX(-50%) translate(10%, 2%) rotate(5deg)",
  ];
  const showPhoto = async (direction: "previous" | "next") => {
    if (pendingDirection || preparingDirection) return;

    setPreparingDirection(direction);
    const nextImageIndex = getImageIndex(direction);
    await preloadImage(destination.images[nextImageIndex]);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRotateBy(nextImageIndex);
      setPreparingDirection(null);
      return;
    }

    document.documentElement.dataset.travelPhotoDirection = direction;
    startTransition(() => setRotateBy(nextImageIndex));
  };
  const finishCardTransition = () => {
    if (!pendingDirection) {
      return;
    }

    setRotateBy((current) => {
      const step = pendingDirection === "next" ? 1 : -1;
      return (
        (current + step + destination.images.length) % destination.images.length
      );
    });
    setPendingDirection(null);
  };
  return (
    <div
      className="relative h-[min(38rem,85vh)] w-full text-black"
      onClick={(e) => e.stopPropagation()}
    >
      {polaroidImages.map((image, index) => {
        const direction = index === 0 ? "previous" : "next";
        return (
          <button
            key={direction}
            type="button"
            aria-label={`Show ${direction} photo of ${destination.name}`}
            title={`${direction === "previous" ? "Previous" : "Next"} photo`}
            disabled={Boolean(pendingDirection || preparingDirection)}
            onClick={() => void showPhoto(direction)}
            onMouseEnter={() => setHighlightedSide(direction)}
            onMouseLeave={() => setHighlightedSide(null)}
            onFocus={() => setHighlightedSide(direction)}
            onBlur={() => setHighlightedSide(null)}
            className="absolute left-1/2 top-0 h-[90%] w-[84%] cursor-pointer border-0 bg-white p-3 shadow-lg transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black motion-reduce:transition-none"
            style={{
              transform: `${backgroundTransforms[index]} ${highlightedSide === direction ? "translateY(-12px)" : ""}`,
              zIndex: index,
            }}
          >
            <img src={image} alt="" className="h-full w-full object-contain" />
          </button>
        );
      })}
      {(["previous", "next"] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          aria-label={direction === "previous" ? "Previous photo" : "Next photo"}
          disabled={Boolean(pendingDirection || preparingDirection)}
          onClick={() => void showPhoto(direction)}
          className={`absolute top-[35%] z-20 flex h-11 w-11 items-center justify-center rounded-full border-0 bg-black text-2xl leading-none text-white shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${direction === "previous" ? "-left-16" : "-right-16"}`}
        >
          <span aria-hidden="true">{direction === "previous" ? "←" : "→"}</span>
        </button>
      ))}

      {incomingImage ? (
        <div
          aria-hidden="true"
          className={`polaroid-card--incoming polaroid-card--incoming-${pendingDirection} absolute left-1/2 top-0 z-[9] h-[94%] w-[88%] bg-white p-4 shadow-xl`}
        >
          <img
            src={incomingImage}
            alt=""
            className="h-[70%] w-full object-contain"
          />
        </div>
      ) : null}

      <ViewTransition
        name="travel-photo"
        update="travel-photo"
        onUpdate={() => () => {
          delete document.documentElement.dataset.travelPhotoDirection;
          setPreparingDirection(null);
        }}
      >
        <div
          className={`polaroid-card absolute left-1/2 top-0 z-10 flex h-[94%] w-[88%] flex-col bg-white p-4 shadow-xl ${
            pendingDirection ? `polaroid-card--${pendingDirection}` : ""
          }`}
          onAnimationEnd={finishCardTransition}
        >
          <div className="relative h-[70%] w-full bg-slate-100">
            <img
              key={activeImage}
              src={activeImage}
              alt={`${destination.name}, photo ${activeImageIndex + 1}`}
              className="h-full w-full object-contain"
            />

          </div>

          <div className="flex min-h-0 flex-1 flex-col pt-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="m-0 text-xl font-semibold leading-tight">
                  {destination.name} ({activeImageIndex + 1}/
                  {destination.images.length})
                </h3>
                <p className="m-0 mt-2 break-words text-lg leading-snug text-gray-700">
                  {destination.description}
                </p>
              </div>
              <Link
                href={`/images/${destination.albumId}/`}
                className="shrink-0 rounded-md border border-gray-300 bg-gray-100 px-3 py-1 text-base font-medium no-underline hover:bg-gray-200"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                View all
              </Link>
            </div>

          </div>
        </div>
      </ViewTransition>
    </div>
  );
}
