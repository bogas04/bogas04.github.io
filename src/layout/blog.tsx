import Head from "next/head";
import Link from "next/link";
import localFont from "next/font/local";
import { useEffect, useState } from "react";

export interface BlogBreadcrumbItem {
  href?: string;
  label: string;
}

interface BlogLayoutProps {
  children: React.ReactNode;
  introduction?: React.ReactNode;
  breadcrumbs?: BlogBreadcrumbItem[];
  readingTimeMinutes?: number;
  title?: string;
  description?: string;
  transitionSlug?: string;
  showComments?: boolean;
  isBlogIndex?: boolean;
  botanicalIndex?: number;
}

const lora = localFont({
  src: "../../public/fonts/lora/italic.ttf",
  style: "italic",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--blog-title-font",
});
const playfair = localFont({
  src: "../../public/fonts/playfair-display/regular.ttf",
  style: "normal",
  weight: "400 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--blog-display-font",
});

let cachedFontStep = 0;

function botanicalForTitle(title: string): string {
  let hash = 5381;
  for (const character of title) {
    hash = Math.imul(hash, 33) + character.codePointAt(0)!;
  }
  hash ^= hash >>> 16;
  return String(((hash >>> 0) % 4) + 1);
}

const BOTANICAL_ARTWORKS: Record<string, { label: string; href: string; image: string; altered: boolean }> = {
  home: {
    label: "Foliage, Flowers and Fruit of the Sacred Lotus in Java",
    href: "https://www.getdailyart.com/en/25278/marianne-north/foliage-flowers-and-fruit-of-the-sacred-lotus-in-java",
    image: "/design/blog-botanical.webp",
    altered: false,
  },
  "1": {
    label: "Foliage and Fruit of Sterculia parviflora",
    href: "https://www.wikiart.org/en/marianne-north/foliage-and-fruit-of-sterculia-parviflora-1870",
    image: "/design/blog-botanical-5.webp",
    altered: false,
  },
  "2": {
    label: "Victoria Regia",
    href: "https://artuk.org/discover/artworks/victoria-regia-88434",
    image: "/design/blog-botanical-8.webp",
    altered: false,
  },
  "3": {
    label: "A New Caledonian Plant, Hibiscus cooperi",
    href: "https://commons.wikimedia.org/wiki/File:Marianne_North_(1830-1890)_-_A_New_Caledonian_Plant,_Hibiscus_cooperi_-_MN708_-_Marianne_North_Gallery.jpg",
    image: "/design/blog-botanical-hibiscus.webp",
    altered: true,
  },
  "4": {
    label: "Flowers of Datura and Humming Birds, Brazil",
    href: "https://commons.wikimedia.org/wiki/File:Marianne_North_(1830-1890)_-_Flowers_of_Datura_and_Humming_Birds,_Brazil_-_MN47_-_Marianne_North_Gallery.jpg",
    image: "/design/blog-botanical-trumpets.webp",
    altered: true,
  },
};

const BlogLayout = ({
  children,
  introduction,
  breadcrumbs,
  readingTimeMinutes,
  title,
  description,
  transitionSlug,
  showComments = false,
  isBlogIndex = false,
  botanicalIndex,
}: BlogLayoutProps) => {
  const [fontStep, setFontStep] = useState(() => cachedFontStep);
  const botanical = isBlogIndex ? "home" : botanicalIndex === undefined
    ? botanicalForTitle(title || "")
    : String((botanicalIndex % 4) + 1);
  const [plate,setPlate] = useState(0);
  const artwork = BOTANICAL_ARTWORKS[isBlogIndex && plate ? String(plate) : botanical];
  useEffect(() => {
    try {
      const storedStep = Number(window.localStorage.getItem("blog-font-step"));
      if (Number.isInteger(storedStep) && storedStep >= -10 && storedStep <= 10) {
        cachedFontStep = storedStep;
        setFontStep(storedStep);
        document.documentElement.style.setProperty("--blog-font-scale", String(Math.pow(1.1, storedStep)));
      }
    } catch {
      // Reading controls still work if browser storage is unavailable.
    }
  }, []);

  const updateFontStep = (amount: number) => {
    setFontStep((currentStep) => {
      const nextStep = Math.min(10, Math.max(-10, currentStep + amount));
      cachedFontStep = nextStep;
      document.documentElement.style.setProperty("--blog-font-scale", String(Math.pow(1.1, nextStep)));
      try { window.localStorage.setItem("blog-font-step", String(nextStep)); } catch { /* Storage is optional. */ }
      return nextStep;
    });
  };

  const resetFontStep = () => {
    try { window.localStorage.removeItem("blog-font-step"); } catch { /* Storage is optional. */ }
    document.documentElement.style.removeProperty("--blog-font-scale");
    cachedFontStep = 0;
    setFontStep(0);
  };

  return (
    <div className={`blog-theme-wall ${lora.variable} ${playfair.variable}`} data-botanical={botanical}>
    <Head>
      {isBlogIndex && Object.entries(BOTANICAL_ARTWORKS)
        .filter(([key]) => key !== "home")
        .map(([, item]) => <link key={item.image} rel="prefetch" as="image" href={item.image} />)}
      {(isBlogIndex || showComments) && <link rel="preconnect" href="https://utteranc.es" crossOrigin="anonymous" />}
      {(isBlogIndex || showComments) && <link rel="preconnect" href="https://api.utteranc.es" crossOrigin="use-credentials" />}
      {isBlogIndex && <link rel="prefetch" as="script" href="https://utteranc.es/client.js" crossOrigin="anonymous" />}
    </Head>
    <main
        className="blog-page relative mx-auto box-border max-w-[46rem] bg-white px-6 py-10 text-slate-800 dark:bg-[#333] dark:text-white [&_a]:dark:text-[lightsalmon] [&_img]:w-full sm:px-10"
        data-blog-transition-slug={transitionSlug}
        style={{
          fontSize: "calc(1em * var(--blog-font-scale, 1))",
        }}
      >
        {breadcrumbs && (
          <header>
            <div className="journal-tools">
            <nav aria-label="Breadcrumb">
              <ol className="blog-view-breadcrumbs mb-6 flex list-none flex-wrap gap-[0.4em] p-0 text-xs font-medium lowercase text-slate-500 dark:text-slate-300 [&_li]:flex [&_li]:items-center [&_li+li]:before:mr-[0.4em] [&_li+li]:before:content-['/'] [&_li+li]:before:opacity-65">
                {breadcrumbs.map((item) => (
                  <li key={`${item.href || "current"}-${item.label}`}>
                    {item.href ? <Link href={item.href} data-blog-transition className="no-underline">{item.label}</Link> : item.label}
                  </li>
                ))}
              </ol>
            </nav>
            <section
              className="blog-view-reading-controls mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-300"
              aria-label="Reading controls"
              style={{ fontSize: "calc(1em / var(--blog-font-scale, 1))" }}
            >
              <button className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md bg-slate-100 px-2 text-[0.8em] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20" type="button" onClick={() => updateFontStep(-1)} disabled={fontStep <= -10} aria-label="Decrease text size">Aa−</button>
              <button className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md bg-slate-100 px-2 text-[0.8em] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20" type="button" onClick={() => updateFontStep(1)} disabled={fontStep >= 10} aria-label="Increase text size">Aa+</button>
              <button className="inline-flex min-h-8 items-center justify-center rounded-md px-2 text-[0.8em] transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-white/10" type="button" onClick={resetFontStep} disabled={fontStep === 0} aria-label="Reset text size">reset</button>
            </section>
            <nav aria-label="Explore blog" className="mb-4 flex flex-wrap items-center gap-4 text-sm">
              {showComments && (
                <a href="#comments">Join the conversation</a>
              )}
              <Link href="/blog/archive" data-blog-transition>archive</Link>
              <Link href="/blog/tags" data-blog-transition>tags</Link>
            </nav>
            </div>
            <figure className="blog-botanical">
              {isBlogIndex ? <button className="w-full" aria-label="Next botanical plate" onClick={()=>setPlate((plate+1)%5)}><img className="blog-botanical-image" src={artwork.image} alt="" width={240} height={112} fetchPriority="high" /></button> : <img className="blog-botanical-image" src={artwork.image} alt="" width={240} height={112} fetchPriority="high" />}
              <figcaption aria-live="polite">
                <a className="block" href={artwork.href}>{artwork.label}</a>
                <span className="block">Marianne North</span>
                {artwork.altered && <span className="block">(AI-altered)</span>}
              </figcaption>
            </figure>
            {title && <h1 className="blog-view-title !mb-3 font-bold !leading-[1.15]">{title}</h1>}
            {description && (
              <p className="blog-view-description mb-5 text-lg leading-snug text-slate-600 dark:text-slate-200">
                {description}
              </p>
            )}
            {readingTimeMinutes && <time className="text-sm" dateTime={`PT${readingTimeMinutes}M`}>{readingTimeMinutes} min read</time>}
            {introduction}
          </header>
        )}
        {children}
    </main>
    </div>
  );
};

export default BlogLayout;
