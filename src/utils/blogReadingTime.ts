import remark from "remark";

// Count visible prose, excluding media descriptions and code rather than URLs
// or Markdown formatting. A caption is identified by its adjacent image's alt
// text; unrelated prose following an image remains part of the estimate.
export function getReadingTimeMinutes(markdown: string): number {
  const tree = remark().parse(markdown) as any;
  const words: string[] = [];
  const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
  const text = (node: any): string => node.type === "text"
    ? node.value
    : (node.children ?? []).map(text).join("");
  const imageAlts = (node: any): string[] => {
    if (node.type === "image" || node.type === "imageReference") return [node.alt ?? ""];
    if (node.type === "link" || node.type === "linkReference" || node.type === "paragraph") {
      return (node.children ?? []).flatMap(imageAlts);
    }
    return [];
  };
  const walk = (node: any) => {
    if (["code", "inlineCode", "image", "imageReference", "definition", "html"].includes(node.type)) return;
    if (node.type === "paragraph") {
      const alts = imageAlts(node);
      const paragraphText = normalize(text(node));
      if (paragraphText && alts.some((alt) => normalize(alt) === paragraphText)) return;
    }
    if (node.type === "text") {
      words.push(node.value);
      return;
    }
    const children = node.children ?? [];
    for (let index = 0; index < children.length; index++) {
      const child = children[index];
      const previous = children[index - 1];
      const alts = previous?.type === "paragraph" ? imageAlts(previous) : [];
      const imageOnly = alts.length > 0 && !normalize(text(previous));
      const isCaption = child.type === "paragraph" && imageOnly &&
        alts.some((alt) => normalize(alt) && normalize(alt) === normalize(text(child)));
      const isVideoCaption = child.type === "paragraph" && child.children?.[0]?.type === "link" &&
        child.children[0].title === "Embed video";
      if (!isCaption && !isVideoCaption) walk(child);
    }
  };
  walk(tree);
  const count = (words.join(" ").match(/\b[\w'-]+\b/g) ?? []).length;
  return Math.max(1, Math.ceil(count / 200));
}
