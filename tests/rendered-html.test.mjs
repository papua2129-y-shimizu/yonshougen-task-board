import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the four-quadrant task board", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>4つのマスで やること整理<\/title>/);
  assert.match(html, /緊急で大切/);
  assert.match(html, /緊急だけど大切ではない/);
  assert.match(html, /緊急ではないけど大切/);
  assert.match(html, /緊急でも大切でもない/);
  assert.match(html, /この場所に 置く/);
  assert.match(html, /og:image/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/);
});

test("keeps task storage and the child-friendly interaction in the product", async () => {
  const [page, layout, css, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /localStorage/);
  assert.match(page, /crypto\.randomUUID/);
  assert.match(page, /toggleTask/);
  assert.match(page, /moveTask/);
  assert.match(page, /removeTask/);
  assert.match(page, /maxLength=\{80\}/);
  assert.match(layout, /lang="ja"/);
  assert.match(layout, /og\.png/);
  assert.match(css, /notebook-lines/);
  assert.match(css, /@media \(max-width: 420px\)/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(access(new URL("../app/_sites-preview", import.meta.url)));
});
