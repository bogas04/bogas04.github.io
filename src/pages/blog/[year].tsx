import Head from "next/head";
import { useRouter } from "next/router";
import { memo, useEffect, useState } from "react";
import "prism-themes/themes/prism-ghcolors.css";

import { WEBSITE_URL } from "../../constants";

import {
  getBlogPostSummaries,
  IBlogPost,
  IBlogPostSummary,
} from "../../utils/blog";
import { getBlogTagColors, getBlogTagSlug } from "../../utils/blogTag";
import {
  getBlogDateParts,
  getBlogPostPath,
} from "../../utils/blogDate";
import SeoTags from "../../components/SeoTags";
import BlogLayout from "../../layout/blog";
import Link from "next/link";
import { ShareLinks } from "../../components/ShareLinks/ShareLinks";
import BlogArchive from "../../components/BlogArchive";
import { formatBlogPhotoCarousels } from "../../utils/blogPhotoCarousel";

const BLOG_PLACEHOLDER_IMAGE = "/img/travel/uk/uk-14.jpg";
const BLOG_PLACEHOLDER_ALT = "DJ shrugging infront of Awkward Hill Cottage in UK";

export async function getStaticPaths() {
  const visiblePosts = getBlogPostSummaries(
    process.env.NODE_ENV === "development"
  );
  const years = Array.from(
    new Set(visiblePosts.map((post) => new Date(post.date).getFullYear()))
  );
  const paths = [
    ...visiblePosts.map((post) => ({ params: { year: post.legacySlug } })),
    ...years.map((year) => ({ params: { year: String(year) } })),
  ];

  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps(context: { params: { year: string } }) {
  const legacyPost = getBlogPostSummaries(
    process.env.NODE_ENV === "development"
  ).find((p) => {
    return p.legacySlug === context.params.year;
  });
  if (legacyPost) {
    return { props: { legacyDestination: getBlogPostPath(legacyPost) } };
  }

  const year = context.params.year;
  const posts = getBlogPostSummaries(
    process.env.NODE_ENV === "development"
  ).filter(
    (candidate) => String(new Date(candidate.date).getFullYear()) === year
  );

  return {
    props: { year, posts },
  };
}

interface IBlogPostProps {
  post: IBlogPost;
  tagCounts?: Record<string, number>;
  botanicalIndex?: number;
}

interface IBlogRouteProps {
  post?: IBlogPost;
  posts?: IBlogPostSummary[];
  year?: string;
  legacyDestination?: string;
  tagCounts?: Record<string, number>;
  botanicalIndex?: number;
}

function BlogPost({ post, tagCounts = {}, botanicalIndex }: IBlogPostProps) {
  const postTitle = `${post.title} | blog | bogas04`;
  const postUrl = `${WEBSITE_URL}${getBlogPostPath(post)}`;
  const postImage = `${WEBSITE_URL}${post.image || BLOG_PLACEHOLDER_IMAGE}`;
  const keywords = ((post.keywords || []) as string[]).join(", ");
  const tags = (post.keywords || []) as string[];
  const dateParts = getBlogDateParts(post.date);
  const sectionLinks = [
    { href: "#blog-article-start", label: "Beginning", depth: 0 },
    ...post.tableOfContents,
    { href: "#comments", label: "Comments", depth: 0 },
  ];
  const [commentsAttempt, setCommentsAttempt] = useState(0);
  const [showCommentsRetry, setShowCommentsRetry] = useState(false);

  useEffect(() => {
    const container = document.getElementById("utterances_thread");
    if (!container) return;

    let widgetResponded = false;
    setShowCommentsRetry(false);
    const onMessage = (event: MessageEvent) => {
      const frame = container.querySelector<HTMLIFrameElement>("iframe.utterances-frame");
      if (event.origin === "https://utteranc.es" && event.source === frame?.contentWindow && event.data?.type === "resize") {
        widgetResponded = true;
        setShowCommentsRetry(false);
      }
    };
    window.addEventListener("message", onMessage);
    const helpTimer = window.setTimeout(() => {
      if (widgetResponded) return;
      try {
        setShowCommentsRetry(Boolean(window.localStorage.getItem("utterances-session")));
      } catch {
        // The widget remains available even when storage is unavailable.
      }
    }, 8000);

    // Utterances creates its iframe with loading="lazy". Start loading it as
    // soon as it is inserted, even when the reader has not reached the footer.
    const observer = new MutationObserver(() => {
      const frame = container.querySelector<HTMLIFrameElement>("iframe.utterances-frame");
      if (frame) {
        frame.loading = "eager";
        observer.disconnect();
      }
    });
    observer.observe(container, { childList: true, subtree: true });

    const script = document.createElement("script");
    script.src = "https://utteranc.es/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("repo", "bogas04/bogas04.github.io");
    script.setAttribute("issue-term", "pathname");
    script.setAttribute("label", "blog-comments");
    script.setAttribute("theme", "preferred-color-scheme");
    container.appendChild(script);

    return () => {
      observer.disconnect();
      window.clearTimeout(helpTimer);
      window.removeEventListener("message", onMessage);
      container.replaceChildren();
    };
  }, [postUrl, commentsAttempt]);

  const retryCommentsSignedOut = () => {
    try {
      window.localStorage.removeItem("utterances-session");
      setShowCommentsRetry(false);
      setCommentsAttempt((attempt) => attempt + 1);
    } catch {
      // If storage is blocked, retain the existing widget and session.
    }
  };

  return (
    <BlogLayout
      botanicalIndex={botanicalIndex}
      title={post.title}
      description={post.description}
      readingTimeMinutes={post.readingTimeMinutes}
      transitionSlug={post.slug}
      showComments
      breadcrumbs={[
        { href: "/", label: "bogas04" },
        { href: "/blog", label: "blog" },
        ...(dateParts
          ? [
              { href: `/blog/${dateParts.year}`, label: dateParts.year },
              {
                href: `/blog/${dateParts.year}/${dateParts.month}`,
                label: dateParts.month,
              },
            ]
          : []),
        { label: "this post" },
      ]}
    >
      <SeoTags
        title={postTitle}
        description={post.description}
        imageUrl={postImage}
        pageUrl={postUrl}
        keywords={keywords}
        noIndex={post.isDraft}
      />

        <nav aria-label="Jump to article sections" className="fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 lg:block">
          <ul className="flex flex-col items-end">
            {sectionLinks.map(({ href, label, depth }) => (
              <li key={href}>
                <a href={href} aria-label={label} style={{ height: `clamp(1rem, ${75 / sectionLinks.length}vh, 1.75rem)` }} className="group relative flex w-10 items-center justify-end rounded-md px-1 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
                  <span aria-hidden="true" className={`block h-0.5 rounded-full bg-[#76546e] opacity-60 transition-[width,opacity] group-hover:w-8 group-hover:opacity-100 group-focus-visible:w-8 group-focus-visible:opacity-100 motion-reduce:transition-none dark:bg-[#e6c8dd] ${depth ? "w-3" : "w-6"}`} />
                  <span aria-hidden="true" className="pointer-events-none absolute right-full mr-2 hidden w-max max-w-64 rounded-md border border-[#cdb6c5] bg-[#fff9f5] px-2 py-1 text-right font-sans text-sm leading-snug text-[#4e3449] shadow-sm group-hover:block group-focus-visible:block dark:border-[#795b74] dark:bg-[#302632] dark:text-[#f4e4ef]">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

      <div className="blog-post-tags mb-7 border-t border-slate-200 pt-4 dark:border-white/15">
        {tags.length > 0 && (
          <ul className="blog-tags !m-0 min-w-0 !items-start" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag} className="flex min-w-0">
                <Link
                  href={`/blog/tags/${getBlogTagSlug(tag)}`}
                  className="min-h-8 min-w-[calc(5ch+0.9em)] max-w-full !text-[var(--tag-text-color)] dark:!text-[var(--tag-text-color-dark)]"
                  style={{
                    "--tag-background-color": getBlogTagColors(tag).backgroundColor,
                    "--tag-text-color": getBlogTagColors(tag).textColor,
                    "--tag-background-color-dark": getBlogTagColors(tag).darkBackgroundColor,
                    "--tag-text-color-dark": getBlogTagColors(tag).darkTextColor,
                  } as React.CSSProperties}
                >
                  <span className="tag-name [overflow-wrap:anywhere]">{tag}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!post.image && (
        <img
          className="blog-placeholder-image"
          src={BLOG_PLACEHOLDER_IMAGE}
          alt={BLOG_PLACEHOLDER_ALT}
        />
      )}

      <div
        id="blog-article-start"
        className="blog-content"
        onKeyDown={(event) => {
          const row = event.target;
          if (!(row instanceof HTMLElement) || !row.matches(".blog-photo-carousel")) return;
          if (event.key !== "Home" && event.key !== "End") return;
          event.preventDefault();
          row.scrollTo({ left: event.key === "Home" ? 0 : row.scrollWidth, behavior: "instant" });
        }}
        dangerouslySetInnerHTML={{ __html: formatBlogPhotoCarousels(post.html) }}
      />

      <footer
        className="blog-post-footer"
        style={{
          borderTop: "1px solid black",
          marginTop: 48,
          paddingTop: 24,
          paddingBottom: 24,
        }}
      >
        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>Like the article?</div>
          <div>
            [
            <a
              href={`https://github.com/bogas04/bogas04.github.io/blame/main/src/blog/${post.fileName}`}
              target="_blank"
            >
              History
            </a>
            ] [
            <a
              href={`https://github.com/bogas04/bogas04.github.io/blob/main/src/blog/${post.fileName}`}
              target="_blank"
            >
              Edit
            </a>
            ]
          </div>
        </section>
        <div style={{ marginTop: 24 }}>
          <a href="/blog.xml">RSS</a> | <a href="/blog.atom">Atom</a>
        </div>
        <div style={{ marginTop: 16 }}>
          <ShareLinks url={postUrl} description={post.description} />
        </div>
        <div style={{ marginTop: 24 }}>
          <section id="comments" aria-label="Comments">
            <div id="utterances_thread" />
            {showCommentsRetry && (
              <p role="status" className="mt-3 text-sm">
                Comments taking a while?{" "}
                <button type="button" className="underline underline-offset-2" onClick={retryCommentsSignedOut}>
                  Retry signed out
                </button>
              </p>
            )}
          </section>
        </div>
      </footer>
    </BlogLayout>
  );
}

function BlogRoute({ post, posts, year, legacyDestination, tagCounts, botanicalIndex }: IBlogRouteProps) {
  const router = useRouter();

  useEffect(() => {
    if (legacyDestination) router.replace(legacyDestination);
  }, [legacyDestination, router]);

  if (legacyDestination) {
    return (
      <>
        <Head>
          <meta httpEquiv="refresh" content={`0;url=${legacyDestination}`} />
          <link rel="canonical" href={`${WEBSITE_URL}${legacyDestination}`} />
        </Head>
        <p>
          This post has moved. <a href={legacyDestination}>Continue to the post</a>.
        </p>
      </>
    );
  }

  if (post) return <BlogPost post={post} tagCounts={tagCounts} botanicalIndex={botanicalIndex} />;

  return (
    <BlogArchive
      heading={`Posts from ${year}`}
      posts={posts || []}
      breadcrumbs={[
        { href: "/", label: "bogas04" },
        { href: "/blog", label: "blog" },
        { label: year || "" },
      ]}
    />
  );
}

export default memo(BlogRoute);
