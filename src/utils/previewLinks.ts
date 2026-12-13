// Next handles Link and router navigation. Native links in Markdown, plain
// images and dynamically opened dialogs also need to stay inside this build.
export function scopePreviewLinks(prefix: string) {
  const selector = "a[href],img[src],video[src],source[src]";
  function update(node: Element) {
    const key = node.tagName === "A" ? "href" : "src";
    const url = node.getAttribute(key);
    if (!url?.startsWith("/") || url.startsWith("//") || url.startsWith(prefix + "/") || url.startsWith("/_next/")) return;
    node.setAttribute(key, prefix + url);
  }
  function scan(node: Node) {
    if (!(node instanceof Element)) return;
    if (node.matches(selector)) update(node);
    node.querySelectorAll(selector).forEach(update);
  }
  scan(document.body);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (record.target instanceof Element && record.target.matches(selector)) update(record.target);
      } else {
        record.addedNodes.forEach(scan);
      }
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ["href", "src"] });
  return () => observer.disconnect();
}
