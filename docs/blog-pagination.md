# Blog listing pagination

The `/blog` listing starts with at most 10 posts. Each **Load more posts** adds
up to 10 more in newest-first order. The selected number of batches is kept in session storage for back
navigation, with a one-batch fallback when storage is unavailable.

Year and tag archives remain complete lists, and existing post URLs and feeds
are unchanged. Without JavaScript, year archive links below the initial batch
provide access to older posts. Drafts retain their existing preview rules.
The [archive index](blog-archive.md) also links to each year with posts.
