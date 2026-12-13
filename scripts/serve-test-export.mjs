// Serve GitHub Pages-style index files and the exported 404 for Playwright.
Bun.serve({
  hostname: "127.0.0.1",
  port: 3001,
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    if (path.split("/").includes("..") || path.includes("\\")) {
      return new Response(null, { status: 400 });
    }
    const files = path.endsWith("/") ? [path + "index.html"] : [path, path + ".html", path + "/index.html"];
    for (const name of files) {
      const file = Bun.file("out" + name);
      if (await file.exists()) return new Response(file);
    }
    return new Response(Bun.file("out/404.html"), { status: 404 });
  },
});
