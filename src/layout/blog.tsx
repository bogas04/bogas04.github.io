import Link from "next/link";
import { useEffect, useState } from "react";

export interface BlogBreadcrumbItem {
  href?: string;
  label: string;
}

interface BlogLayoutProps {
  children: React.ReactNode;
  breadcrumbs?: BlogBreadcrumbItem[];
  readingTimeMinutes?: number;
  title?: string;
  description?: string;
  transitionSlug?: string;
  showComments?: boolean;
  isBlogIndex?: boolean;
  botanicalIndex?: number;
}

let cachedFontStep = 0;

function botanicalForTitle(title: string): string {
  let hash = 5381;
  for (const character of title) {
    hash = Math.imul(hash, 33) + character.codePointAt(0)!;
  }
  hash ^= hash >>> 16;
  return String(((hash >>> 0) % 4) + 1);
}

const BOTANICAL_ARTWORKS: Record<string, { label: string; href: string; altered: boolean }> = {
  home: {
    label: "Foliage, Flowers and Fruit of the Sacred Lotus in Java",
    href: "https://www.getdailyart.com/en/25278/marianne-north/foliage-flowers-and-fruit-of-the-sacred-lotus-in-java",
    altered: false,
  },
  "1": {
    label: "Foliage and Fruit of Sterculia parviflora",
    href: "https://www.wikiart.org/en/marianne-north/foliage-and-fruit-of-sterculia-parviflora-1870",
    altered: false,
  },
  "2": {
    label: "Victoria Regia",
    href: "https://artuk.org/discover/artworks/victoria-regia-88434",
    altered: false,
  },
  "3": {
    label: "A New Caledonian Plant, Hibiscus cooperi",
    href: "https://commons.wikimedia.org/wiki/File:Marianne_North_(1830-1890)_-_A_New_Caledonian_Plant,_Hibiscus_cooperi_-_MN708_-_Marianne_North_Gallery.jpg",
    altered: true,
  },
  "4": {
    label: "Flowers of Datura and Humming Birds, Brazil",
    href: "https://commons.wikimedia.org/wiki/File:Marianne_North_(1830-1890)_-_Flowers_of_Datura_and_Humming_Birds,_Brazil_-_MN47_-_Marianne_North_Gallery.jpg",
    altered: true,
  },
};

const BlogLayout = ({
  children,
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
  const fontScale = Math.pow(1.1, fontStep);
  const botanical = isBlogIndex ? "home" : botanicalIndex === undefined
    ? botanicalForTitle(title || "")
    : String((botanicalIndex % 4) + 1);
  const artwork = BOTANICAL_ARTWORKS[botanical];

  useEffect(() => {
    const storedStep = Number(window.localStorage.getItem("blog-font-step"));
    if (Number.isInteger(storedStep) && storedStep >= -10 && storedStep <= 10) {
      cachedFontStep = storedStep;
      setFontStep(storedStep);
    }
  }, []);

  const updateFontStep = (amount: number) => {
    setFontStep((currentStep) => {
      const nextStep = Math.min(10, Math.max(-10, currentStep + amount));
      cachedFontStep = nextStep;
      window.localStorage.setItem("blog-font-step", String(nextStep));
      return nextStep;
    });
  };

  const resetFontStep = () => {
    window.localStorage.removeItem("blog-font-step");
    cachedFontStep = 0;
    setFontStep(0);
  };

  return (
    <div className="blog-theme-wall" data-botanical={botanical}>
    <main
        className="blog-page relative mx-auto box-border max-w-[46rem] bg-white px-6 py-10 text-slate-800 dark:bg-[#333] dark:text-white [&_a]:dark:text-[lightsalmon] [&_img]:w-full sm:px-10"
        data-blog-transition-slug={transitionSlug}
        style={{
          fontSize: `${fontScale}em`,
        }}
      >
        {breadcrumbs && (
          <header>
            <nav aria-label="Breadcrumb">
              <ol className="blog-view-breadcrumbs mb-6 flex list-none flex-wrap gap-[0.4em] p-0 text-xs font-medium lowercase text-slate-500 dark:text-slate-300 [&_li]:flex [&_li]:items-center [&_li+li]:before:mr-[0.4em] [&_li+li]:before:content-['/'] [&_li+li]:before:opacity-65">
                {breadcrumbs.map((item) => (
                  <li key={`${item.href || "current"}-${item.label}`}>
                    {item.href ? <Link href={item.href} data-blog-transition className="no-underline">{item.label}</Link> : item.label}
                  </li>
                ))}
              </ol>
            </nav>
            {title && <h1 className="blog-view-title !mb-3 font-bold !leading-[1.15]">{title}</h1>}
            {description && (
              <p className="blog-view-description mb-5 text-lg leading-snug text-slate-600 dark:text-slate-200">
                {description}
              </p>
            )}
            <section
              className="blog-view-reading-controls mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-300"
              aria-label="Reading controls"
              style={{ fontSize: `${1 / fontScale}em` }}
            >
              {readingTimeMinutes && (
                <time dateTime={`PT${readingTimeMinutes}M`}>
                  {readingTimeMinutes} min read
                </time>
              )}
              {readingTimeMinutes && <span aria-hidden="true">|</span>}
              <button className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md bg-slate-100 px-2 text-[0.8em] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20" type="button" onClick={() => updateFontStep(-1)} disabled={fontStep <= -10} aria-label="Decrease text size">Aa−</button>
              <button className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md bg-slate-100 px-2 text-[0.8em] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20" type="button" onClick={() => updateFontStep(1)} disabled={fontStep >= 10} aria-label="Increase text size">Aa+</button>
              <button className="inline-flex min-h-8 items-center justify-center rounded-md px-2 text-[0.8em] transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-white/10" type="button" onClick={resetFontStep} disabled={fontStep === 0} aria-label="Reset text size">reset</button>
            </section>
            <nav aria-label="Explore blog" className="mb-4 flex flex-wrap items-center gap-4 text-sm">
              {showComments && (
                <a href="#comments">Join the conversation</a>
              )}
              <Link href="/blog/archive" data-blog-transition>archive</Link>
              {!showComments && <Link href="/blog/tags" data-blog-transition>tags</Link>}
            </nav>
            <figure className="blog-botanical">
              <div className="blog-botanical-image" aria-hidden="true" />
              <figcaption>
                <a className="block" href={artwork.href}>{artwork.label}</a>
                <span className="block">Marianne North</span>
                {artwork.altered && <span className="block">(AI-altered)</span>}
              </figcaption>
            </figure>
          </header>
        )}
        {children}
    </main>
    </div>
  );
};

export default BlogLayout;
