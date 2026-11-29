const WEBHOOK_PATH = "/telegram/webhook";
const MAX_TELEGRAM_FILE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1440;
const MAX_ALBUM_BYTES = 40 * 1024 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function derLength(length) {
  if (length < 128) return Uint8Array.of(length);
  const bytes = [];
  let rest = length;
  while (rest > 0) {
    bytes.unshift(rest & 255);
    rest >>>= 8;
  }
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
}

function der(tag, content) {
  const length = derLength(content.length);
  const result = new Uint8Array(1 + length.length + content.length);
  result[0] = tag;
  result.set(length, 1);
  result.set(content, 1 + length.length);
  return result;
}

function concatBytes(...parts) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function pemPkcs1ToPkcs8(pem) {
  const raw = pem
    .replace(/-----BEGIN RSA PRIVATE KEY-----/g, "")
    .replace(/-----END RSA PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  const pkcs1 = Uint8Array.from(atob(raw), (char) => char.charCodeAt(0));
  const algorithm = der(0x30, Uint8Array.of(0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00));
  return der(0x30, concatBytes(der(0x02, Uint8Array.of(0)), algorithm, der(0x04, pkcs1)));
}

async function githubJwt(env) {
  const now = Math.floor(Date.now() / 1000);
  const head = base64Url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const body = base64Url(new TextEncoder().encode(JSON.stringify({
    iat: now - 30,
    exp: now + 8 * 60,
    iss: env.GITHUB_APP_ID,
  })));
  const unsigned = `${head}.${body}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemPkcs1ToPkcs8(env.GITHUB_APP_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`;
}

async function githubToken(env) {
  const jwt = await githubJwt(env);
  const response = await fetch(`https://api.github.com/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, {
    method: "POST",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${jwt}`,
      "content-type": "application/json",
      "user-agent": "bogas04-telegram-bot",
      "x-github-api-version": "2022-11-28",
    },
    body: JSON.stringify({ repositories: [env.GITHUB_REPO] }),
  });
  const result = await response.json();
  if (!response.ok || !result.token) throw new Error(`GitHub installation token failed (${response.status})`);
  return result.token;
}

async function githubRequest(token, path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${options.owner}/${options.repo}${path}`, {
    ...options.fetch,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "user-agent": "bogas04-telegram-bot",
      "x-github-api-version": "2022-11-28",
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`GitHub request failed (${response.status}): ${payload.message || "unknown error"}`);
  return payload;
}

async function getFile(token, env, path, ref) {
  try {
    const result = await githubRequest(token, `/contents/${path}?ref=${encodeURIComponent(ref)}`, {
      owner: env.GITHUB_OWNER,
      repo: env.GITHUB_REPO,
    });
    return new TextDecoder().decode(Uint8Array.from(atob(result.content.replace(/\n/g, "")), (char) => char.charCodeAt(0)));
  } catch (error) {
    if (String(error.message).includes("(404)")) return null;
    throw error;
  }
}

async function createBlob(token, env, content, encoding = "utf-8") {
  return githubRequest(token, "/git/blobs", {
    owner: env.GITHUB_OWNER,
    repo: env.GITHUB_REPO,
    fetch: {
      method: "POST",
      body: JSON.stringify({ content, encoding }),
    },
  });
}

function safeTitle(text) {
  const firstLine = text.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || "A moment";
  return firstLine.replace(/^#+\s*/, "").slice(0, 100);
}

function parsePost(text) {
  const [firstLine, ...remainingLines] = text.split(/\r?\n/);
  const title = safeTitle(firstLine || "");
  const body = remainingLines.join("\n").trim();
  return title && body ? { title, body } : null;
}

function safeSlug(text) {
  return text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "moment";
}

function quoteYaml(value) {
  return JSON.stringify(value);
}

function markdownImageAlt(value) {
  return value.replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}

function dateStamp(date) {
  return date.toISOString().slice(0, 10);
}

function blogMarkdown(title, body, createdAt, image) {
  const description = body.replace(/\s+/g, " ").slice(0, 180);
  const images = image ? (Array.isArray(image) ? image : [image]) : [];
  const content = [body.trim(), ...images.map((item) => `[![${markdownImageAlt(item.alt)}](/img/now/${item.id}.jpg)](/images/now/${item.id}/)`)].join("\n\n");
  return `---\ntitle: ${quoteYaml(title)}\ndescription: ${quoteYaml(description)}\ndate: ${quoteYaml(createdAt.toISOString())}\ncategories: []\nkeywords: [now]\n---\n\n${content}\n`;
}

function imageSidecar(title, alt, date, caption) {
  return `---\ntitle: ${quoteYaml(title)}\nalt: ${quoteYaml(alt)}\ntakenAt: ${quoteYaml(dateStamp(date))}\nlocation:\npublished: true\nfeatured: false\noptimized: true\noptimizationVersion: "3"\n---\n\n${caption.trim()}\n`;
}

function freshAlbum(id, date) {
  const day = dateStamp(date);
  return `---\ntitle: now\nsummary: Small moments, shared as they happen.\ncover: ${id}\ncategory: random\nstartDate: ${day}\nendDate: ${day}\npublished: true\n---\n\nA scrapbook of moments shared through Telegram.\n`;
}

function updateAlbumDates(markdown, id, date) {
  const day = dateStamp(date);
  const result = markdown
    .replace(/^cover:.*$/m, (line) => line)
    .replace(/^endDate:.*$/m, (line) => `endDate: ${day}`);
  if (!/^cover:/m.test(result)) return freshAlbum(id, date);
  return result;
}

function insertNowAlbum(registry) {
  const data = JSON.parse(registry);
  data.albums ||= [];
  if (!data.albums.some((album) => album.id === "now")) {
    data.albums.push({ id: "now", path: "public/img/now" });
    data.albums.sort((a, b) => a.id.localeCompare(b.id));
  }
  return `${JSON.stringify(data, null, 2)}\n`;
}

function base64Bytes(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function telegramCall(env, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`Telegram ${method} failed`);
  return result.result;
}

async function registerTelegramWebhook(env) {
  await telegramCall(env, "setWebhook", {
    url: "https://bot.bogas04.fyi/telegram/webhook",
    secret_token: env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message"],
  });
  const info = await telegramCall(env, "getWebhookInfo", {});
  return json({
    ok: true,
    url: info.url,
    pendingUpdates: info.pending_update_count || 0,
    lastError: info.last_error_message || null,
  });
}

function commandText(message) {
  const raw = message.text || message.caption || "";
  const match = raw.match(/^\/now(?:@bogas04_bot)?(?:\s+|$)/i);
  if (!match) return null;
  const entities = message.text ? message.entities : message.caption_entities;
  let formatted = raw;
  // Telegram entity offsets are UTF-16 code units, as are JavaScript string offsets.
  const bodyStart = raw.indexOf("\n", match[0].length);
  const links = (entities || []).filter((entity) => entity.type === "text_link" && bodyStart >= 0 && entity.offset > bodyStart && entity.length > 0)
    .sort((a, b) => b.offset - a.offset);
  let nextOffset = raw.length;
  for (const entity of links) {
    const end = entity.offset + entity.length;
    if (end > nextOffset || end > raw.length) continue;
    let url;
    try { url = new URL(entity.url); } catch { continue; }
    if (!["http:", "https:"].includes(url.protocol)) continue;
    const label = raw.slice(entity.offset, end).replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
    const href = url.href.replace(/\(/g, "%28").replace(/\)/g, "%29");
    formatted = formatted.slice(0, entity.offset) + `[${label}](${href})` + formatted.slice(end);
    nextOffset = entity.offset;
  }
  return formatted.slice(match[0].length).trim();
}

function largestPhoto(message) {
  if (!Array.isArray(message.photo) || !message.photo.length) return null;
  return message.photo.reduce((largest, current) => current.file_size > (largest.file_size || 0) ? current : largest);
}

async function sanitizedPhoto(env, fileId, budget) {
  const details = await telegramCall(env, "getFile", { file_id: fileId });
  if (!details.file_path || details.file_size > MAX_TELEGRAM_FILE_BYTES) {
    throw new Error("That photo is too large for this bot to download (20 MB maximum).");
  }
  const response = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${details.file_path}`);
  if (!response.ok) throw new Error("Telegram could not provide that photo.");
  const input = new Uint8Array(await response.arrayBuffer());
  if (!input.length || input.length > MAX_TELEGRAM_FILE_BYTES) throw new Error("That photo is too large or empty.");
  budget.remaining -= input.length;
  if (budget.remaining < 0) throw new Error("The album is too large (40 MB total maximum).");

  const optimized = await env.IMAGES.input(input)
    .transform({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "scale-down", metadata: "none" })
    .output({ format: "image/jpeg", quality: 95 });
  const result = optimized.response();
  if (result.headers.get("content-type") !== "image/jpeg") {
    throw new Error("Cloudflare did not return the expected sanitized JPEG.");
  }
  return new Uint8Array(await result.arrayBuffer());
}

async function commitFiles(env, files, commitMessage) {
  const token = await githubToken(env);
  const owner = env.GITHUB_OWNER;
  const repo = env.GITHUB_REPO;
  const branch = env.GITHUB_BRANCH;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const ref = await githubRequest(token, `/git/ref/heads/${encodeURIComponent(branch)}`, { owner, repo });
    const parentSha = ref.object.sha;
    const parent = await githubRequest(token, `/git/commits/${parentSha}`, { owner, repo });
    const tree = [];
    for (const file of files) {
      const blob = await createBlob(token, env, file.content, file.encoding || "utf-8");
      tree.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const nextTree = await githubRequest(token, "/git/trees", {
      owner,
      repo,
      fetch: { method: "POST", body: JSON.stringify({ base_tree: parent.tree.sha, tree }) },
    });
    const commit = await githubRequest(token, "/git/commits", {
      owner,
      repo,
      fetch: {
        method: "POST",
        body: JSON.stringify({ message: commitMessage, tree: nextTree.sha, parents: [parentSha] }),
      },
    });
    try {
      await githubRequest(token, `/git/refs/heads/${encodeURIComponent(branch)}`, {
        owner,
        repo,
        fetch: { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) },
      });
      return commit.html_url;
    } catch (error) {
      if (!String(error.message).includes("(422)") || attempt === 2) throw error;
    }
  }
  throw new Error("Could not update the repository after several concurrent changes.");
}

async function publish(env, message, { title, body }, altText, updateId, albumMessages = null) {
  if (await env.BOT_STATE.get(`done:${updateId}`)) return;
  const telegramDate = new Date((message.date || Math.floor(Date.now() / 1000)) * 1000);
  const id = `${dateStamp(telegramDate).replace(/-/g, "")}-${String(message.message_id).padStart(6, "0")}-${safeSlug(title).slice(0, 24)}`;
  const files = [{
    path: `src/blog/now ${id}.md`,
    content: "",
  }];
  let photoId = null;
  const photos = albumMessages || (largestPhoto(message) ? [message] : []);
  if (photos.length) {
    const descriptions = Array.isArray(altText) ? altText : [altText];
    if (descriptions.length !== photos.length || descriptions.some((value) => !value)) throw new Error("Please provide an alt description for each photo.");
    if (photos.reduce((total, item) => total + (largestPhoto(item)?.file_size || 0), 0) > MAX_ALBUM_BYTES) throw new Error("The album is too large (40 MB total maximum).");
    const images = [];
    let outputBytes = 0;
    const inputBudget = { remaining: MAX_ALBUM_BYTES };
    for (let index = 0; index < photos.length; index++) {
      const photo = largestPhoto(photos[index]);
      if (!photo) throw new Error("Only photo albums are supported.");
      const imageId = photos.length === 1 ? id : `${id}-${String(index + 1).padStart(2, "0")}`;
      const image = await sanitizedPhoto(env, photo.file_id, inputBudget);
      outputBytes += image.length;
      if (outputBytes > MAX_ALBUM_BYTES) throw new Error("The processed album is too large (40 MB total maximum).");
      images.push({ id: imageId, alt: descriptions[index] });
      files.push(
        { path: `public/img/now/${imageId}.jpg`, content: base64Bytes(image), encoding: "base64" },
        { path: `public/img/now/${imageId}.md`, content: imageSidecar(title, descriptions[index], telegramDate, body) },
      );
    }
    photoId = images[0].id;
    files[0].content = blogMarkdown(title, body, telegramDate, images);
    const token = await githubToken(env);
    const branch = env.GITHUB_BRANCH;
    const currentIndex = await getFile(token, env, "public/img/now/index.md", branch);
    const currentRegistry = await getFile(token, env, "gallery/albums.json", branch);
    if (!currentRegistry) throw new Error("Could not find gallery/albums.json.");
    files.push({
      path: "gallery/albums.json",
      content: insertNowAlbum(currentRegistry),
    });
    files.push({
      path: "public/img/now/index.md",
      content: currentIndex ? updateAlbumDates(currentIndex, photoId, telegramDate) : freshAlbum(photoId, telegramDate),
    });
  } else {
    files[0].content = blogMarkdown(title, body, telegramDate, null);
  }
  const commitUrl = await commitFiles(env, files, `now: ${title.slice(0, 60)}`);
  await env.BOT_STATE.put(`done:${updateId}`, "1", { expirationTtl: 60 * 60 * 24 * 30 });
  await telegramCall(env, "sendMessage", {
    chat_id: message.chat.id,
    text: `Published to /now${photoId ? " and /images/now" : ""}. The site will update after the build finishes.\n${commitUrl}`,
    disable_web_page_preview: true,
  });
}

async function processUpdate(env, update) {
  const message = update.message;
  if (!message || !message.chat || !message.from) return;
  if (String(message.chat.id) !== String(env.TELEGRAM_CHAT_ID) || String(message.from.id) !== String(env.TELEGRAM_USER_ID) || message.chat.type !== "private") return;
  const updateKey = `done:${update.update_id}`;
  if (await env.BOT_STATE.get(updateKey)) return;

  const instructions = "Send /now followed by a title on the first line and a description on the next line. Attach one photo if you like.\n\nExample:\n/now A quiet morning\nCoffee and a little sunshine.";
  if (message.text === "/start" || message.text === "/start@bogas04_bot") {
    await telegramCall(env, "sendMessage", {
      chat_id: message.chat.id,
      text: instructions,
    });
    return;
  }

  if (message.media_group_id) {
    const group = String(message.media_group_id);
    const prefix = `album:${message.chat.id}:${group}:`;
    if (await env.BOT_STATE.get(`album-done:${message.chat.id}:${group}`)) return;
    // Each message has its own key: concurrent webhook writes cannot overwrite siblings.
    await env.BOT_STATE.put(`${prefix}${String(message.message_id).padStart(20, "0")}`, JSON.stringify(message), { expirationTtl: 60 * 60 });
    const text = commandText(message);
    if (text !== null) {
      const post = parsePost(text);
      if (!post) { await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: instructions }); return; }
      await env.BOT_STATE.put(`pending:${message.chat.id}`, JSON.stringify({ message, post, updateId: update.update_id, group }), { expirationTtl: 60 * 60 });
      await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: "For this photo album, reply with the total number of photos on the first line, then one alt description per photo on separate lines, in album order. Send the reply after the entire album has arrived." });
    }
    return;
  }

  const text = commandText(message);
  if (text !== null) {
    const post = parsePost(text);
    if (!post) {
      await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: instructions });
      return;
    }
    const photo = largestPhoto(message);
    if (!photo) {
      await publish(env, message, post, "", update.update_id);
      return;
    }
    await env.BOT_STATE.put(`pending:${message.chat.id}`, JSON.stringify({ message, post, updateId: update.update_id }), { expirationTtl: 60 * 60 });
    await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: "Reply with a short alt description of what is visible in the photo. The post will publish after that." });
    return;
  }

  const pendingRaw = await env.BOT_STATE.get(`pending:${message.chat.id}`);
  if (!pendingRaw) return;
  const altText = (message.text || "").trim();
  const pending = JSON.parse(pendingRaw);
  if (!pending.group && (!altText || altText.length > 500)) {
    await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: "Please reply with a plain text image description, up to 500 characters." });
    return;
  }
  if (pending.group) {
    const lines = (message.text || "").split(/\r?\n/).map((line) => line.trim());
    const count = Number(lines.shift());
    if (!Number.isInteger(count) || count < 2 || count > 10 || lines.length !== count || lines.some((line) => !line || line.length > 500)) {
      await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: "Reply with the photo count (2–10) on the first line, followed by one non-empty alt description per photo, each up to 500 characters." });
      return;
    }
    const prefix = `album:${message.chat.id}:${pending.group}:`;
    const listed = await env.BOT_STATE.list({ prefix });
    const album = (await Promise.all(listed.keys.map((key) => env.BOT_STATE.get(key.name)))).filter(Boolean).map(JSON.parse).sort((a, b) => a.message_id - b.message_id);
    if (album.length !== count || !listed.list_complete) {
      await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: `I can see ${album.length} of ${count} photos so far. Please retry the same reply shortly; nothing has been published.` });
      return;
    }
    if (album.some((item) => !largestPhoto(item))) {
      await telegramCall(env, "sendMessage", { chat_id: message.chat.id, text: "This album contains unsupported media. Please resend photos only." });
      return;
    }
    await publish(env, pending.message, pending.post, lines, pending.updateId, album);
    await env.BOT_STATE.put(`album-done:${message.chat.id}:${pending.group}`, "1", { expirationTtl: 60 * 60 * 24 * 30 });
    await env.BOT_STATE.put(updateKey, "1", { expirationTtl: 60 * 60 * 24 * 30 });
    await env.BOT_STATE.delete(`pending:${message.chat.id}`);
    return;
  }
  // Preserve photo posts that were awaiting alt text before this Worker update.
  const post = pending.post || { title: safeTitle(pending.text), body: pending.text };
  await publish(env, pending.message, post, altText, pending.updateId);
  await env.BOT_STATE.delete(`pending:${message.chat.id}`);
}

async function handleUpdate(env, update) {
  try {
    await processUpdate(env, update);
  } catch (error) {
    console.error("Telegram update failed", error instanceof Error ? error.message : "unknown error");
    const message = update.message;
    if (message?.chat?.id) {
      await telegramCall(env, "sendMessage", {
        chat_id: message.chat.id,
        text: error instanceof Error ? `I couldn't publish that update: ${error.message}` : "I couldn't publish that update. Please try again.",
      }).catch(() => {});
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") return new Response("bogas04 telegram bot is ready");
    if (url.pathname === "/telegram/admin/register") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      if (!env.TELEGRAM_WEBHOOK_SECRET || request.headers.get("authorization") !== `Bearer ${env.TELEGRAM_WEBHOOK_SECRET}`) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        return await registerTelegramWebhook(env);
      } catch (error) {
        console.error("Telegram webhook registration failed", error instanceof Error ? error.message : "unknown error");
        return json({ ok: false, error: error instanceof Error ? error.message : "Registration failed" }, 502);
      }
    }
    if (url.pathname !== WEBHOOK_PATH) return new Response("Not found", { status: 404 });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    if (request.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }
    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    ctx.waitUntil(handleUpdate(env, update));
    return json({ ok: true });
  },
};
