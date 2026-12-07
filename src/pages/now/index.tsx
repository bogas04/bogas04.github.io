import NowPost from "../../components/NowPost";
import { getBlogPostSummaries, getNowPosts } from "../../utils/blog";
import { getGalleryManifest } from "../../utils/gallery-server";

export async function getStaticProps() {
  const nowPosts = getNowPosts();
  const [latestPost] = nowPosts;
  const feedCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  return {
    props: {
      post: latestPost || null,
      nowPosts,
      feedCutoff,
      nowPostCount: nowPosts.length,
      photoCount: getGalleryManifest().images.length,
      blogPostCount: getBlogPostSummaries().length,
    },
  };
}

export default NowPost;
