import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect } from "react";

import { getBlogPostSummaries, IBlogPostSummary } from "../../../utils/blog";
import {
  BLOG_TAG_ALIASES,
  getBlogTagColors,
  getBlogTagSlug,
} from "../../../utils/blogTag";
import BlogArchive from "../../../components/BlogArchive";

export async function getStaticPaths() {
  const includeDrafts = process.env.NODE_ENV === "development";
  const tags = Array.from(
    new Set(
      getBlogPostSummaries(includeDrafts)
        .flatMap((post) => (post.keywords || []) as string[])
        .map(getBlogTagSlug),
    ),
  );

  return {
    paths: [...tags, ...Object.keys(BLOG_TAG_ALIASES)]
      .filter((tag) => tag && tag !== "tags")
      .map((tag) => ({ params: { tag } })),
    fallback: false,
  };
}

export async function getStaticProps(context: { params: { tag: string } }) {
  const includeDrafts = process.env.NODE_ENV === "development";
  const tag = context.params.tag;
  const redirectTo = BLOG_TAG_ALIASES[tag];
  if (redirectTo) return { props: { tag, redirectTo } };

  const posts = getBlogPostSummaries(includeDrafts).filter((post) =>
    ((post.keywords || []) as string[]).some(
      (keyword) => getBlogTagSlug(keyword) === tag,
    ),
  );
  const tagName =
    posts
      .flatMap((post) => (post.keywords || []) as string[])
      .find((keyword) => getBlogTagSlug(keyword) === tag) || tag;

  return {
    props: { tag, tagName, posts },
  };
}

interface TagArchiveProps {
  tag: string;
  tagName?: string;
  posts?: IBlogPostSummary[];
  redirectTo?: string;
}

function TagArchive({ tag, tagName, posts, redirectTo }: TagArchiveProps) {
  const router = useRouter();

  useEffect(() => {
    if (redirectTo) router.replace(`/blog/tags/${redirectTo}`);
  }, [redirectTo, router]);

  if (redirectTo) {
    const destination = `/blog/tags/${redirectTo}`;
    return (
      <>
        <Head>
          <meta httpEquiv="refresh" content={`0;url=${destination}`} />
          <link
            rel="canonical"
            href={`https://bogas04.fyi${destination}`}
          />
        </Head>
        <p>
          This tag has moved. <a href={destination}>Continue to the tag</a>.
        </p>
      </>
    );
  }

  const displayName = tagName || tag;
  const colors = getBlogTagColors(displayName);

  return (
    <BlogArchive
      heading={
        <>
          Posts tagged{" "}
          <span
            className="blog-tag"
            style={{
              "--tag-background-color": colors.backgroundColor,
              "--tag-text-color": colors.textColor,
              "--tag-background-color-dark": colors.darkBackgroundColor,
              "--tag-text-color-dark": colors.darkTextColor,
            } as React.CSSProperties}
          >
            <span className="tag-name">{displayName}</span>
            <span className="tag-count">
              {posts?.length || 0}
            </span>
          </span>
        </>
      }
      posts={posts || []}
      breadcrumbs={[
        { href: "/", label: "bogas04" },
        { href: "/blog", label: "blog" },
        { href: "/blog/tags", label: "tags" },
        { label: displayName },
      ]}
    />
  );
}

export default TagArchive;
