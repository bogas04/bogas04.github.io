import type { GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";
import { getBlogPostSummaries, getNowPostSummaries } from "../utils/blog";
import { getBlogDateParts, getBlogPostPath } from "../utils/blogDate";
import { getBlogTagSlug } from "../utils/blogTag";

export const getStaticProps: GetStaticProps<{ randomPages: string[] }> = () => {
  const posts = getBlogPostSummaries();
  const paths = new Set(["/", "/blog/", "/blog/tags/", "/now/", "/plays/", "/feeds/", "/stats/"]);
  for (const post of posts) {
    paths.add(`${getBlogPostPath(post)}/`);
    const date = getBlogDateParts(post.date);
    if (date) {
      paths.add(`/blog/${date.year}/`);
      paths.add(`/blog/${date.year}/${date.month}/`);
    }
    const keywords = Array.isArray(post.keywords) ? post.keywords : post.keywords ? [post.keywords] : [];
    for (const keyword of keywords) {
      const tag = getBlogTagSlug(keyword);
      if (tag && tag !== "tags") paths.add(`/blog/tags/${tag}/`);
    }
  }
  for (const post of getNowPostSummaries()) if (post.slug) paths.add(`/now/${encodeURIComponent(post.slug)}/`);
  return { props: { randomPages: [...paths] } };
};

export default function RandomPage({ randomPages }: { randomPages: string[] }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (!router.isReady || started.current || randomPages.length === 0) return;
    started.current = true;
    void router.replace(randomPages[Math.floor(Math.random() * randomPages.length)]);
  }, [router, randomPages]);
  return <>
    <Head><title>Random | bogas04</title><meta name="robots" content="noindex" /></Head>
    <main className="p-6"><p>Finding a random page…</p><p><Link href="/slashes/">Browse all pages</Link> if you aren’t redirected.</p></main>
  </>;
}
