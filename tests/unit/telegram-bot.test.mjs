import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import test from "node:test";
import worker from "../../cloudflare/telegram-bot/src/index.js";

test("Telegram separates title and description for text and photo posts", async () => {
  const store = new Map();
  const blobs = [];
  const replies = [];
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs1", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
  const env = {
    TELEGRAM_WEBHOOK_SECRET: "secret", TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "1", TELEGRAM_USER_ID: "2",
    GITHUB_OWNER: "owner", GITHUB_REPO: "repo", GITHUB_BRANCH: "main", GITHUB_APP_ID: "1", GITHUB_INSTALLATION_ID: "2", GITHUB_APP_PRIVATE_KEY: privateKey,
    BOT_STATE: { get: async (key) => store.get(key), put: async (key, value) => store.set(key, value), delete: async (key) => store.delete(key), list: async ({ prefix }) => ({ keys: [...store.keys()].filter((key) => key.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) },
    IMAGES: { input: () => ({ transform: () => ({ output: async () => ({ response: () => new Response("jpeg", { headers: { "content-type": "image/jpeg" } }) }) }) }) },
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const address = String(url);
    const body = options.body && JSON.parse(options.body);
    if (address.endsWith("/sendMessage")) { replies.push(body.text); return Response.json({ ok: true, result: {} }); }
    if (address.endsWith("/getFile")) return Response.json({ ok: true, result: { file_path: "photo.jpg", file_size: 4 } });
    if (address.includes("/file/bot")) return new Response("jpeg");
    if (address.includes("/access_tokens")) return Response.json({ token: "github-token" });
    if (address.includes("/contents/public/img/now/index.md")) return Response.json({}, { status: 404 });
    if (address.includes("/contents/gallery/albums.json")) return Response.json({ content: btoa('{"albums":[]}') });
    if (address.includes("/git/ref/heads/")) return Response.json({ object: { sha: "parent" } });
    if (address.endsWith("/git/commits/parent")) return Response.json({ tree: { sha: "base" } });
    if (address.endsWith("/git/blobs")) { blobs.push(body); return Response.json({ sha: `blob${blobs.length}` }); }
    if (address.endsWith("/git/trees")) return Response.json({ sha: "tree" });
    if (address.endsWith("/git/commits")) return Response.json({ sha: "commit", html_url: "https://example.test/commit" });
    if (address.includes("/git/refs/heads/")) return Response.json({});
    throw new Error(`Unexpected request: ${address}`);
  };
  const send = async (id, fields) => {
    let task;
    const request = new Request("https://example.test/telegram/webhook", {
      method: "POST", headers: { "x-telegram-bot-api-secret-token": "secret" },
      body: JSON.stringify({ update_id: id, message: { message_id: id, date: 1700000000, chat: { id: 1, type: "private" }, from: { id: 2 }, ...fields } }),
    });
    assert.equal((await worker.fetch(request, env, { waitUntil: (promise) => { task = promise; } })).status, 200);
    await task;
  };
  try {
    await send(1, { text: "/now Only a title" });
    assert.match(replies.at(-1), /description on the next line/);
    assert.equal(blobs.length, 0);
    await send(2, { text: "/now Morning\nCoffee and sunshine.\nAnother line." });
    assert.match(blobs[0].content, /title: "Morning"\ndescription: "Coffee and sunshine\. Another line\."/);
    assert.match(blobs[0].content, /\n\nCoffee and sunshine\.\nAnother line\.\n$/);
    await send(3, { caption: "/now Evening\nA quiet walk.", photo: [{ file_id: "photo", file_size: 4 }] });
    assert.match(replies.at(-1), /alt description/);
    await send(4, { text: "Trees at sunset" });
    const post = blobs.find((blob) => blob.content?.includes('title: "Evening"') && blob.content.includes("keywords: [now]"));
    assert.match(post.content, /description: "A quiet walk\."/);
    assert.match(post.content, /\n\nA quiet walk\.\n\n\[!\[Trees at sunset\]/);
    const sidecar = blobs.find((blob) => blob.content?.includes('alt: "Trees at sunset"'));
    assert.match(sidecar.content, /\n\nA quiet walk\.\n$/);
    const text = "/now Links\n😀 Read this article today.";
    await send(5, { text, entities: [{ type: "text_link", offset: text.indexOf("this article"), length: "this article".length, url: "https://example.com/a(b)" }] });
    assert.ok(blobs.some((blob) => blob.content?.includes("😀 Read [this article](https://example.com/a%28b%29) today.")));
    await send(7, { media_group_id: "album-1", photo: [{ file_id: "second", file_size: 4 }] });
    const caption = "/now Album\nSee this place.";
    await send(6, { media_group_id: "album-1", caption, caption_entities: [{ type: "text_link", offset: caption.indexOf("this place"), length: 10, url: "https://example.com/" }], photo: [{ file_id: "first", file_size: 4 }] });
    assert.match(replies.at(-1), /total number of photos/);
    const beforeAlbum = blobs.length;
    await send(8, { text: "3\nFirst alt\nSecond alt\nThird alt" });
    assert.match(replies.at(-1), /2 of 3/);
    assert.equal(blobs.length, beforeAlbum);
    await send(9, { text: "2\nFirst alt\nSecond alt" });
    const albumPost = blobs.find((blob) => blob.content?.includes('title: "Album"') && blob.content.includes("keywords: [now]"));
    assert.match(albumPost.content, /See \[this place\]\(https:\/\/example\.com\/\)/);
    assert.ok(albumPost.content.indexOf("![First alt]") < albumPost.content.indexOf("![Second alt]"));
    assert.match(albumPost.content, /-01\.jpg/);
    assert.match(albumPost.content, /-02\.jpg/);
    const afterAlbum = blobs.length;
    await send(7, { media_group_id: "album-1", photo: [{ file_id: "second", file_size: 4 }] });
    await send(9, { text: "2\nFirst alt\nSecond alt" });
    assert.equal(blobs.length, afterAlbum);
    await send(10, { media_group_id: "mixed", caption: "/now Mixed\nSome media.", photo: [{ file_id: "first", file_size: 4 }] });
    await send(11, { media_group_id: "mixed", video: { file_id: "video" } });
    await send(12, { text: "2\nFirst alt\nSecond alt" });
    assert.match(replies.at(-1), /unsupported media/);
    assert.equal(blobs.length, afterAlbum);
    await send(13, { media_group_id: "large", caption: "/now Large\nPhotos.", photo: [{ file_id: "first", file_size: 25 * 1024 * 1024 }] });
    await send(14, { media_group_id: "large", photo: [{ file_id: "second", file_size: 25 * 1024 * 1024 }] });
    await send(15, { text: "2\nFirst alt\nSecond alt" });
    assert.match(replies.at(-1), /40 MB total/);
    assert.equal(blobs.length, afterAlbum);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
