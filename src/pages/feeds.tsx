import Link from "next/link";
import { useEffect, useState } from "react";
import type { GetStaticProps } from "next";
import SeoTags from "../components/SeoTags";
import { getBlogPostSummaries, getNowPostSummaries } from "../utils/blog";
import { getBlogPostPath } from "../utils/blogDate";
import { getFeedPreviewUrl, getGalleryFeedImages } from "../utils/gallery";
import { getGalleryManifest } from "../utils/gallery-server";

type Preview = { title: string; href: string };
type ImagePreview = Preview & { src: string; alt: string; width: number; height: number };
type FeedPreviews = { blog: Preview[]; now: Preview[]; images: ImagePreview[]; screenshots: ImagePreview[] };

export const getStaticProps: GetStaticProps<{ previews: FeedPreviews }> = () => {
  const gallery = getGalleryManifest();
  const photos = (screenshots: boolean) => getGalleryFeedImages(gallery, screenshots).slice(0, 3).map(({ image }) => ({ title: screenshots ? image.albumTitle : image.title || image.alt, href: image.photoUrl, src: getFeedPreviewUrl(image), alt: image.alt, width: 240, height: 240 }));
  return { props: { previews: {
    blog: getBlogPostSummaries().slice(0, 3).map((post) => ({ title: post.title || post.slug || "Untitled post", href: getBlogPostPath(post) })),
    now: getNowPostSummaries().slice(0, 3).map((post) => ({ title: post.title || post.slug || "Untitled update", href: `/now/${encodeURIComponent(post.slug || "")}` })),
    images: photos(false), screenshots: photos(true),
  } } };
};

function RecentLinks({ items }: { items: Preview[] }) {
  return items.length ? <ul className="m-0 list-none space-y-2 border-t border-[#dce7f1] p-0 pt-3">{items.map((item) => <li key={item.href} className="flex gap-2 text-[13px] leading-snug"><span aria-hidden="true" className="text-[#8baac7]">›</span><Link href={item.href} className="text-[#174e95] underline decoration-[#a6bed8] underline-offset-2 hover:text-[#0c376a]">{item.title}</Link></li>)}</ul> : <p className="text-xs text-[#667687]">No updates yet.</p>;
}

function RecentImages({ items, showAlbum = false }: { items: ImagePreview[]; showAlbum?: boolean }) {
  return items.length ? <ul className="m-0 grid list-none grid-cols-3 gap-2 border-t border-[#dce7f1] p-0 pt-3">{items.map((item) => <li key={item.href} className="min-w-0"><Link href={item.href} className="group block text-[#174e95] no-underline"><img src={item.src} alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" className="block aspect-square w-full border border-[#c5d6e6] bg-[#eaf2fa] object-cover transition-opacity group-hover:opacity-80" />{showAlbum && <span className="mt-1 block text-[11px] leading-tight group-hover:underline">{item.title}</span>}</Link></li>)}</ul> : <p className="text-xs text-[#667687]">No updates yet.</p>;
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const time = now?.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const date = now?.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const hours = now ? (now.getHours() % 12) * 30 + now.getMinutes() / 2 : 0;
  const minutes = now ? now.getMinutes() * 6 : 0;
  return <div className="flex items-center gap-5 rounded-sm border border-[#c9dbed] bg-gradient-to-br from-[#f5faff] to-[#dcecff] p-4 text-[#274f7e]">
    <svg aria-hidden="true" viewBox="0 0 100 100" className="h-24 w-24 shrink-0"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#9cbad8" strokeWidth="2" />{Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="9" x2="50" y2="15" stroke="#799abc" strokeWidth="2" transform={`rotate(${i * 30} 50 50)`} />)}{now && <><line x1="50" y1="50" x2="50" y2="28" stroke="#315d87" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hours} 50 50)`} /><line x1="50" y1="50" x2="50" y2="19" stroke="#467ca9" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minutes} 50 50)`} /></>}<circle cx="50" cy="50" r="4" fill="#e9b33f" /></svg>
    <div><p className="m-0 text-xs font-bold uppercase tracking-wide text-[#6e89a5]">Your local time</p>{now ? <><p className="mb-1 mt-1 text-2xl font-bold tabular-nums">{time}</p><p className="m-0 text-sm">{date}</p></> : <p className="mb-0 mt-1 text-sm">Clock loads with JavaScript.</p>}</div>
  </div>;
}

function Gadget({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return <section className="flex h-full flex-col overflow-hidden border border-[#a9bdd3] bg-white shadow-[0_1px_3px_rgba(0,0,0,.14)]">
    <h2 className="m-0 border-b border-[#b5c9df] bg-gradient-to-b from-[#f4f8fd] to-[#dbe9f7] px-3 py-2 font-[Arial,sans-serif] text-sm font-bold text-[#244a75]">{title}</h2>
    <div className="flex flex-1 flex-col p-4 text-sm leading-relaxed text-[#333] sm:p-5"><div className="space-y-3">{children}</div>{actions && <div className="mt-auto flex flex-wrap gap-2 pt-5">{actions}</div>}</div>
  </section>;
}

function FeedButton({ href, label, format }: { href: string; label: string; format: "RSS" | "Atom" }) {
  return <a className="inline-flex min-h-10 items-center justify-center gap-2 rounded-sm border border-[#b9cbe0] bg-gradient-to-b from-white to-[#eaf2fc] px-3 py-2 font-bold leading-tight text-[#174e95] no-underline shadow-[0_1px_1px_rgba(0,0,0,.08)] transition-colors hover:border-[#8daed1] hover:from-[#f3f8ff] hover:to-[#dcecff]" href={href} aria-label={`${label} ${format}`}>
    {format === "RSS" ? <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-[#df6b24]" fill="currentColor"><circle cx="4" cy="16" r="2" /><path d="M2 8v3a7 7 0 0 1 7 7h3C12 12.48 7.52 8 2 8Zm0-6v3c7.18 0 13 5.82 13 13h3C18 9.16 10.84 2 2 2Z" /></svg> : <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#4678ad]" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)" /><ellipse cx="12" cy="12" rx="10" ry="4" /></svg>}
    {format}
  </a>;
}

export default function FeedsPage({ previews }: { previews: FeedPreviews }) {
  return <main className="min-h-screen bg-[#e8f0f8] font-[Arial,Helvetica,sans-serif] text-[#222]">
    <SeoTags title="Feeds | divjot" description="Follow Divjot's blog, scrapbook, and images in your feed reader." pageUrl="https://bogas04.fyi/feeds/" />
    <header className="relative bg-[#d4e8f7] bg-cover bg-center" style={{ backgroundImage: 'linear-gradient(to bottom, rgba(220,236,250,.18), rgba(220,236,250,.28)), url("/img/travel/bali/bali-1.jpg")' }}>
      <div className="mx-auto max-w-6xl px-4 pb-5 pt-4 sm:px-8 sm:pb-8">
        <nav aria-label="Site navigation" className="ml-auto flex w-fit flex-wrap justify-end gap-4 rounded-sm bg-white/90 px-3 py-2 text-xs font-bold text-[#174e95] shadow-sm"><Link href="/">home</Link><Link href="/blog/">blog</Link><Link href="/now/">now</Link></nav>
        <div className="mx-auto my-6 max-w-2xl rounded-sm border border-white/70 bg-white/90 px-5 py-6 shadow-[0_2px_12px_rgba(17,49,75,.15)] sm:my-9 sm:px-8 sm:py-8">
          <h1 className="mb-2 text-center font-[Arial,sans-serif] text-4xl font-normal tracking-tight text-[#326bb2] sm:text-5xl"><span className="text-[#cf593f]">i</span>Divjot</h1>
          <p className="mb-5 text-center text-sm text-[#344d60]">A little homepage for keeping up with my corner of the web.</p>
          <form action="https://cse.google.com/cse" method="get" role="search" className="flex gap-2">
            <label htmlFor="site-search" className="sr-only">Search bogas04.fyi</label>
            <input type="hidden" name="cx" value="37d681496c04744d9" />
            <input id="site-search" name="q" type="search" required placeholder="Search bogas04.fyi" className="min-w-0 flex-1 border border-[#8ca4bd] bg-white px-3 py-2 text-base text-[#222] shadow-inner" />
            <button type="submit" className="border border-[#8fa3b9] bg-gradient-to-b from-white to-[#e3eaf2] px-4 py-2 text-sm font-bold text-[#263e56] hover:from-[#f1f7ff]">Search</button>
          </form>
          <p className="mb-0 mt-2 text-center text-xs text-[#344d60]">Search this site with Google</p>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-8 sm:pt-7">
      <div className="grid gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-3">
        <Gadget title="What is a feed?"><p className="mt-0">A feed brings new posts into a feed reader, so you can follow sites in one place.</p><p className="mb-0">Choose a feed, then copy its address into your reader to subscribe. Each stream is available in RSS and Atom; pick whichever format your reader prefers.</p></Gadget>
        <Gadget title="Date & time"><Clock /></Gadget>
        <Gadget title="Blog" actions={<><FeedButton href="/blog.xml" label="Blog" format="RSS" /><FeedButton href="/blog.atom" label="Blog" format="Atom" /></>}><p>Longer writing on work, technology, life, and whatever else is on my mind.</p><RecentLinks items={previews.blog} /></Gadget>
        <Gadget title="Now / scrapbook" actions={<><FeedButton href="/now.xml" label="Now" format="RSS" /><FeedButton href="/now.atom" label="Now" format="Atom" /></>}><p>Shorter updates about what I&apos;m thinking, doing, reading, or enjoying right now.</p><RecentLinks items={previews.now} /></Gadget>
        <Gadget title="Images" actions={<><FeedButton href="/images.xml" label="Images" format="RSS" /><FeedButton href="/images.atom" label="Images" format="Atom" /></>}><p className="min-h-[3.25em]">Photos from my gallery, including travel and other pictures.</p><RecentImages items={previews.images} /></Gadget>
        <Gadget title="Game screenshots" actions={<><FeedButton href="/screenshots.xml" label="Game screenshots" format="RSS" /><FeedButton href="/screenshots.atom" label="Game screenshots" format="Atom" /></>}><p className="min-h-[3.25em]">Screenshots from the games I&apos;ve played and the worlds I&apos;ve explored.</p><RecentImages items={previews.screenshots} showAlbum /></Gadget>
      </div>
      <p className="mt-6 text-xs text-[#526b80]">Wallpaper: <Link href="/images/bali/">Bali, Indonesia</Link> · Inspired by iGoogle</p>
    </div>
  </main>;
}
