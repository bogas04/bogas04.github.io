import slugify from "slugify";
import remark from "remark";
import sanitizeDefaults from "hast-util-sanitize/lib/github.json";

// @ts-ignore
import html from "remark-html";
// @ts-ignore
import prism from "remark-prism";
// @ts-ignore
import headings from "remark-autolink-headings";
// @ts-ignore
import slug from "remark-slug";

export const sanitize = (str: string) =>
  str.replace(/  /gi, " ").replace(/['"]/gi, "").trim();

export const sanitizeDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-us").replace(/\//gi, "-");
};

export const slugifiyTitleDate = (title: string, date: string) =>
  `${slugify(title)}-${sanitizeDate(date)}`.toLowerCase();

export const slugifyTitle = (title: string) => slugify(title).toLowerCase();

export interface IBlogPostMeta {
  keywords?: string | string[];
  date?: string;
  title?: string;
  slug?: string;
  legacySlug?: string;
  description?: string;
}

export function parseHead(rawHead: string) {
  const lines = rawHead
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const meta: IBlogPostMeta = {};

  let previousTag: keyof IBlogPostMeta;

  for (const line of lines) {
    if (line.includes(":")) {
      const [tag, ...content] = line.split(":");
      previousTag = tag as keyof IBlogPostMeta;
      meta[previousTag] = sanitize(content.join(":"));
      continue;
    }
    meta[previousTag] += sanitize(line);
  }

  meta.keywords = ((meta.keywords as unknown) as string)
    .trim()
    .slice(1, -1)
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  meta.slug = slugifyTitle(meta.title);
  meta.legacySlug = slugifiyTitleDate(meta.title, meta.date);

  return meta;
}

export function toMarkdown(content: string) {
  const rendered = remark()
    .use(prism)
    .use(slug)
    .use(headings, {
      behavior: "prepend",
      content: {
        type: "element",
        tagName: "span",
        children: [{ type: "text", value: "#" }],
      },
    })
    // Keep generated heading IDs aligned with their fragment links. `remark-html`
    // otherwise applies its safe default `user-content-` prefix to every ID.
    .use(html, {
      sanitize: {
        clobberPrefix: "",
        attributes: {
          ...sanitizeDefaults.attributes,
          input: [["type", "checkbox"], ["disabled", true]],
          li: [["className", "task-list-item"]],
          pre: ["className"],
          code: ["className"],
          span: ["className"],
        },
      },
    })
    .processSync(content)
    .toString();

  const videoTitles: Record<string, string> = {
    "AI7-GsQF2b8": "Slow add to cart",
    oWcN4Jcrlmw: "React scan showing add to cart re-renders",
    "6oo2svMIfYc": "Add to cart before and after the fix",
    eRjWn17kqhI: "App startup comparison, January to March 2022",
    _ygR9MF5J2M: "App startup comparison, April to June 2022",
    "dQn-d7tsiH8": "Blinkit app startup animation",
    oQTfEJKXYfE: "udaan app startup animation",
  };
  const withVideos = rendered.replace(
    /<p><a href="https:\/\/www\.youtube\.com\/(?:watch\?v=|shorts\/)([\w-]{11})(?:\?feature=share)?" title="Embed video">Watch the original video<\/a>/g,
    (link, id: string) => {
      const portrait = link.includes("/shorts/");
      const title = videoTitles[id] ?? "YouTube video";
      return `<div class="blog-video${portrait ? " blog-video-portrait" : ""}"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${link}`;
    }
  );

  return withVideos.replace(
    /(<h([1-6])\b[^>]*\bid="([^"]+)"[^>]*>)<a href="#\3" aria-hidden="true" tabindex="-1"><span>#<\/span><\/a>((?:(?!<a\b)[\s\S])*?)<\/h\2>/g,
    (_match, openingTag, level, id, headingContent) =>
      `${openingTag}<a class="heading-permalink" href="#${id}" tabindex="0"><span class="heading-permalink-icon" aria-hidden="true">#</span><span class="heading-permalink-text">${headingContent}</span></a></h${level}>`
  ).replace(
    /(<h([1-6])\b[^>]*\bid="([^"]+)"[^>]*>)<a href="#\3" aria-hidden="true" tabindex="-1"><span>#<\/span><\/a>/g,
    (_match, openingTag, _level, id) =>
      `${openingTag}<a class="heading-permalink-standalone" href="#${id}" aria-label="Link to this section">#</a>`
  );
}

export function linkBlogImages(html: string) {
  return html.replace(
    /<img\b((?:"[^"]*"|'[^']*'|[^'">])*?)\bsrc=("[^"]*"|'[^']*')((?:"[^"]*"|'[^']*'|[^'">])*)>/gi,
    (image, beforeSrc, quotedSource, afterSrc, offset, sourceHtml) => {
      const precedingAnchors: string[] = sourceHtml
        .slice(0, offset)
        .match(/<\/?a\b[^>]*>/gi) ?? [];
      const isAlreadyLinked = precedingAnchors.reduce(
        (depth, tag) => depth + (tag.startsWith("</") ? -1 : 1),
        0
      ) > 0;
      if (isAlreadyLinked) return image;

      const source = quotedSource.slice(1, -1);
      return `<a class="blog-image-link" href="${source}" target="_blank" rel="noopener noreferrer">${image}</a>`;
    }
  );
}

export function getHeroImage(html: string) {
  try {
    return html.match(/<img\b[^>]+?src\s*=\s*['"]?([^\s'"?#>]+)/)[1];
  } catch (err) {
    return null;
  }
}
