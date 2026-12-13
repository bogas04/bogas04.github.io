import Link from "next/link";
import BlogLayout from "../../layout/blog";
import SeoTags from "../../components/SeoTags";
import { WEBSITE_URL } from "../../constants";
import { getBlogPostSummaries } from "../../utils/blog";

export async function getStaticProps() {
  const posts = getBlogPostSummaries(process.env.NODE_ENV === "development");
  const counts = new Map<number, number>();
  for (const post of posts) {
    const year = new Date(post.date).getFullYear();
    if (Number.isFinite(year)) counts.set(year, (counts.get(year) || 0) + 1);
  }
  const years = [...counts].sort(([a], [b]) => b - a).map(([year, count]) => ({ year, count }));
  return { props: { years } };
}

export default function BlogArchiveIndex({ years }: { years: { year: number; count: number }[] }) {
  const counts = new Map(years.map(({ year, count }) => [year, count]));
  const first = years.at(-1)?.year;
  const last = years[0]?.year;
  const timeline = first !== undefined && last !== undefined
    ? Array.from({ length: last - first + 1 }, (_, index) => first + index)
    : [];
  return (
    <BlogLayout title="archive" breadcrumbs={[{ href: "/", label: "bogas04" }, { href: "/blog", label: "blog" }, { label: "archive" }]}>
      <SeoTags title="archive | bogas04's blog" description="Browse blog posts by year." pageUrl={`${WEBSITE_URL}/blog/archive`} />
      <p className="mb-8 leading-relaxed text-slate-600 dark:text-slate-200">
        Dear reader, it seems you want to read more of my writings, perhaps understand me a bit better and hear my story evolve. I hope this archive allows you to peruse them at your own pace.
      </p>
      <div dir="rtl" className="overflow-x-auto pb-3 [scrollbar-width:thin]" tabIndex={0} role="region" aria-label="Blog archive timeline, scroll horizontally">
        <ul dir="ltr" className="relative m-0 flex min-w-[42rem] list-none border-t-2 border-slate-400 p-0 dark:border-slate-400" aria-label="Blog archive timeline years">
          {timeline.map((year) => {
            const count = counts.get(year);
            return <li key={year} className="relative flex min-h-20 flex-1 flex-col items-center pt-4 text-center text-xs tabular-nums">
              <span aria-hidden="true" className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-slate-500 dark:bg-slate-300" />
              <span aria-hidden="true" className="absolute left-1/4 top-0 h-1.5 w-px bg-slate-300 dark:bg-slate-500" />
              <span aria-hidden="true" className="absolute left-3/4 top-0 h-1.5 w-px bg-slate-300 dark:bg-slate-500" />
              {count ? <><Link href={`/blog/${year}`} data-blog-transition className="font-semibold focus-visible:outline-2 focus-visible:outline-offset-4">{year}</Link><span className="mt-1 text-slate-600 dark:text-slate-300">({count} {count === 1 ? "post" : "posts"})</span></> : <span className="text-slate-400 dark:text-slate-400" aria-label={`${year}, no posts`}>{year}</span>}
            </li>;
          })}
        </ul>
      </div>
      <ul className="mt-6 list-none space-y-3 p-0" aria-label="Blog archive years">
        {years.map(({ year, count }) => <li key={year}><Link href={`/blog/${year}`} data-blog-transition>{year}</Link> <span className="text-sm text-slate-500 dark:text-slate-300">({count} {count === 1 ? "post" : "posts"})</span></li>)}
      </ul>
    </BlogLayout>
  );
}
