import BlogRoute from "../../[year]";
import {
  getBlogPost,
  getBlogPostSummaries,
  IBlogPost,
} from "../../../../utils/blog";
import { getBlogDateParts } from "../../../../utils/blogDate";

export async function getStaticPaths() {
  const includeDrafts = process.env.NODE_ENV === "development";
  return {
    paths: getBlogPostSummaries(includeDrafts).flatMap((post) => {
      const dateParts = getBlogDateParts(post.date);
      return dateParts
        ? [{ params: { ...dateParts, slug: post.slug } }]
        : [];
    }),
    fallback: false,
  };
}

export async function getStaticProps(context: {
  params: { year: string; month: string; slug: string };
}) {
  const { year, month, slug } = context.params;
  const postSummary = getBlogPostSummaries(
    process.env.NODE_ENV === "development"
  ).find((candidate) => {
    const dateParts = getBlogDateParts(candidate.date);
    return (
      candidate.slug === slug &&
      dateParts?.year === year &&
      dateParts.month === month
    );
  });

  if (!postSummary) return { notFound: true };
  const post = getBlogPost(postSummary.fileName);
  if (!post) return { notFound: true };
  const publishedPosts = getBlogPostSummaries();
  const publishedIndex = publishedPosts.findIndex((candidate) => candidate.fileName === postSummary.fileName);
  // Count from oldest to newest so publishing a new post leaves earlier choices alone.
  const botanicalIndex = publishedIndex < 0 ? null : publishedPosts.length - 1 - publishedIndex;
  const tagCounts = publishedPosts.reduce<Record<string, number>>(
    (counts, candidate) => {
      ((candidate.keywords || []) as string[]).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
      return counts;
    },
    {}
  );

  return { props: { post, tagCounts, botanicalIndex } };
}

interface BlogPostPageProps {
  post: IBlogPost;
  tagCounts: Record<string, number>;
  botanicalIndex: number | null;
}

export default function BlogPostPage({ post, tagCounts, botanicalIndex }: BlogPostPageProps) {
  return <BlogRoute post={post} tagCounts={tagCounts} botanicalIndex={botanicalIndex ?? undefined} />;
}
