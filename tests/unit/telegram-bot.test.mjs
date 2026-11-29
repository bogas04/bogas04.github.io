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
    BOT_STATE: { get: async (key) => store.get(key), put: async (key, value) => store.set(key, value), delete: async (key) => store.delete(key) },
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
  } finally {
    globalThis.fetch = originalFetch;
  }
});
