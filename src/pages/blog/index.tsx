import { memo, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { BLOG_URL } from "../../constants";
import SeoTags from "../../components/SeoTags";
import { getBlogPostSummaries, IBlogPostSummary } from "../../utils/blog";
import { getBlogPostPath } from "../../utils/blogDate";
import { getBlogTagColors, getBlogTagSlug } from "../../utils/blogTag";
import { consumePendingBlogPostTransition } from "../../utils/blogViewTransition";
import BlogLayout, { BlogBreadcrumbItem } from "../../layout/blog";

import Link from "next/link";
import { flushSync } from "react-dom";

export async function getStaticProps() {
  const posts = getBlogPostSummaries(process.env.NODE_ENV === "development");

  return {
    props: { posts },
  };
}

export interface IBlogListingProps {
  posts: IBlogPostSummary[];
  heading?: ReactNode;
  breadcrumbs?: BlogBreadcrumbItem[];
}

const formatBlogPreviewDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));

const getBlogPreviewTags = (keywords: IBlogPostSummary["keywords"]) =>
  Array.isArray(keywords) ? keywords : keywords ? [keywords] : [];

export function BlogListing({
  posts,
  heading,
  breadcrumbs,
}: IBlogListingProps) {
  const router = useRouter();
  const isLocalDevelopment = process.env.NODE_ENV === "development";
  const [drafts, setDrafts] = useState<IBlogPostSummary[]>([]);
  const [batchCount, setBatchCount] = useState(1);
  const [selectedDraft, setSelectedDraft] = useState<IBlogPostSummary | null>(
    null,
  );
  const [transitioningPostSlug, setTransitioningPostSlug] = useState<
    string | null
  >(consumePendingBlogPostTransition);
  const showDrafts =
    isLocalDevelopment || router.query["be-more-vulnerable"] === "1";

  useEffect(() => {
    if (!showDrafts || isLocalDevelopment) return;

    fetch("/_be-more-vulnerable.json")
      .then((response) => response.json())
      .then(setDrafts)
      .catch(() => setDrafts([]));
  }, [isLocalDevelopment, showDrafts]);

  const visiblePosts = showDrafts
    ? [...posts, ...drafts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      )
    : posts;
  const paginate = !heading;
  const storageKey = `blog-batches:${router.asPath}`;
  const visibleCount = paginate ? Math.min(visiblePosts.length, batchCount * 10) : visiblePosts.length;
  const displayedPosts = visiblePosts.slice(0, visibleCount);
  const archiveYears = [...new Set(posts.map((post) => new Date(post.date).getUTCFullYear()).filter(Number.isFinite))];

  useEffect(() => {
    if (!router.isReady || !paginate) return;
    try {
      const saved = Number(window.sessionStorage.getItem(storageKey));
      setBatchCount(Number.isSafeInteger(saved) && saved > 0 ? saved : 1);
    } catch {
      setBatchCount(1);
    }
  }, [router.isReady, paginate, storageKey]);

  const loadMorePosts = () => {
    const next = batchCount + 1;
    setBatchCount(next);
    try {
      window.sessionStorage.setItem(storageKey, String(next));
    } catch {
      // Pagination still works when browser storage is unavailable.
    }
  };
  const selectedDraftUrl = selectedDraft
    ? `https://github.com/bogas04/bogas04.github.io/blob/main/src/blog/${encodeURIComponent(selectedDraft.fileName)}`
    : "";

  return (
    <BlogLayout
      introduction={!heading && (
        <div className="journal-intro">
        <p className="blog-list-description mb-5 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-200">
          If you&apos;re interested in sporadic writing about React, React
          Native, and emotions, then you&apos;ve come to the right place.
        </p>
        </div>
      )}
      isBlogIndex={!heading && !breadcrumbs}
      breadcrumbs={
        breadcrumbs || [{ href: "/", label: "bogas04" }, { label: "blog" }]
      }
      title="bogas04's blog"
    >
      <SeoTags
        title="blog | bogas04"
        description="My thoughts on work, life and world."
        imageUrl=""
        pageUrl={BLOG_URL}
      />

      {heading && (
        <p className="mb-8 text-sm text-slate-500 lowercase dark:text-slate-300">
          {heading}
        </p>
      )}

      <ul aria-label="Blog posts" className="m-0 p-0 leading-normal">
        {displayedPosts.map((post) => {
          const tags = getBlogPreviewTags(post.keywords);
          const articleHref = getBlogPostPath(post);
          const handlePostClick = (
            event: React.MouseEvent<HTMLAnchorElement>,
          ) => {
            if (post.isDraft && !isLocalDevelopment) {
              event.preventDefault();
              setSelectedDraft(post);
              return;
            }
            flushSync(() => setTransitioningPostSlug(post.slug));
          };

          return (
            <li
              className="blog-list-item list-none border-b border-slate-200 py-8 first:pt-0 dark:border-white/15"
              key={post.title}
            >
              <div className="flex flex-col-reverse items-start justify-between gap-6 transition-colors min-[801px]:flex-row">
                <div className="flex flex-col content-between">
                  <Link
                    href={articleHref}
                    data-blog-transition={
                      !post.isDraft || isLocalDevelopment || undefined
                    }
                    className="no-underline"
                    onClick={handlePostClick}
                  >
                    <h2
                      className="flex items-center pb-2 text-xl font-semibold tracking-[-0.02em]"
                      style={
                        transitioningPostSlug === post.slug
                          ? { viewTransitionName: "blog-title" }
                          : undefined
                      }
                    >
                      {post.title}{" "}
                      {post.isDraft && (
                        <small className="ml-2.5 bg-yellow-400 p-1 text-[8px] font-bold uppercase text-black">
                          draft
                        </small>
                      )}
                    </h2>
                  </Link>

                  {tags.length > 0 && (
                    <div
                      className="mb-2 flex flex-wrap gap-1.5"
                      aria-label="Tags"
                    >
                      {tags.map((tag) => {
                        const colors = getBlogTagColors(tag);
                        return (
                          <Link
                            href={`/blog/tags/${getBlogTagSlug(tag)}`}
                            className="blog-preview-tag"
                            key={tag}
                            style={
                              {
                                "--tag-background-color":
                                  colors.backgroundColor,
                                "--tag-text-color": colors.textColor,
                                "--tag-background-color-dark":
                                  colors.darkBackgroundColor,
                                "--tag-text-color-dark": colors.darkTextColor,
                              } as React.CSSProperties
                            }
                          >
                            {tag}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  <Link
                    href={articleHref}
                    data-blog-transition={
                      !post.isDraft || isLocalDevelopment || undefined
                    }
                    className="no-underline"
                    onClick={handlePostClick}
                  >
                    <p className="blog-list-description mb-3 leading-relaxed text-slate-600 dark:text-slate-200">
                      {post.description}
                    </p>
                    <div className="journal-date mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-200">
                      <time dateTime={post.date}>
                        {formatBlogPreviewDate(post.date)}
                      </time>
                      <time
                        className="before:mr-2 before:content-['·']"
                        dateTime={`PT${post.readingTimeMinutes}M`}
                        aria-label={`${post.readingTimeMinutes} ${post.readingTimeMinutes === 1 ? "minute" : "minutes"} estimated reading time`}
                      >
                        {post.readingTimeMinutes}{" "}
                        {post.readingTimeMinutes === 1 ? "min" : "mins"} read
                      </time>
                    </div>
                  </Link>
                </div>
                <Link
                  href={articleHref}
                  data-blog-transition={
                    !post.isDraft || isLocalDevelopment || undefined
                  }
                  className="blog-list-image relative h-52 w-full overflow-hidden rounded-lg min-[801px]:h-auto min-[801px]:min-w-[30%] min-[801px]:max-w-[30%]"
                  onClick={handlePostClick}
                >
                  <img
                    className="blog-list-image-main relative z-10 h-full w-full object-cover aspect-[5/3]"
                    style={
                      transitioningPostSlug === post.slug
                        ? { viewTransitionName: "blog-image" }
                        : undefined
                    }
                    src={post.image || "/img/travel/uk/uk-14.jpg"}
                    alt={`Image for ${post.title}`}
                  />
                  <img
                    className="blog-list-image-backdrop"
                    src={post.image || "/img/travel/uk/uk-14.jpg"}
                    alt=""
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      {paginate && visibleCount < visiblePosts.length && (
        <button type="button" onClick={loadMorePosts} className="blog-load-more mt-8 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-white/30 dark:text-slate-100 dark:hover:bg-white/10">
          Load more posts
        </button>
      )}
      {paginate && <noscript><style>{".blog-load-more { display: none; }"}</style><nav aria-label="Blog archives"><p>Browse older posts by year:</p>{archiveYears.map((year) => <span key={year}><Link href={`/blog/${year}`}>{year}</Link>{" "}</span>)}</nav></noscript>}

      {selectedDraft && (
        <div
          className="fixed inset-0 z-10 grid place-items-center bg-black/55 p-4"
          role="presentation"
          onMouseDown={() => setSelectedDraft(null)}
        >
          <section
            className="w-full max-w-[30rem] border-2 border-current bg-[Canvas] p-6 text-[CanvasText] shadow-[8px_8px_0_rgba(0,0,0,0.3)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="draft-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="draft-modal-title" className="mt-0">
              Uh-uh-uh!
            </h2>
            <p>
              You are attempting to read a draft, which would be unpolished.
            </p>
            <p>Are you sure you want to read it?</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                className="cursor-pointer border border-current bg-[CanvasText] px-3 py-2 no-underline text-[Canvas]"
                href={selectedDraftUrl}
              >
                Yes, take me to the draft
              </a>
              <button
                className="cursor-pointer rounded-none border border-current bg-transparent px-3 py-2 font-inherit text-inherit"
                type="button"
                onClick={() => setSelectedDraft(null)}
              >
                No, take me back
              </button>
            </div>
          </section>
        </div>
      )}
      {!heading && <footer className="blog-post-footer mt-10 text-center font-display text-base">
        <p>
          There&apos;s <a href="/blog.xml">/blog.xml</a> and{" "}
          <a href="/blog.atom">/blog.atom</a> support as well! See{" "}
          <Link href="/feeds/">all feeds</Link> for more ways to follow along.
        </p>
        <p className="blog-inspiration blog-list-description max-w-2xl leading-relaxed">
          My blog page design is inspired by Mariane North and Victorian era.
        </p>
      </footer>}
    </BlogLayout>
  );
}

export default memo(BlogListing);
