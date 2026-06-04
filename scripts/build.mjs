import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "src");
const publicRoot = path.join(root, "public");
const dist = path.join(root, "dist");
const pagesRoot = path.join(publicRoot, "pages");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(publicRoot, dist, { recursive: true });
await cp(src, path.join(dist, "kit"), { recursive: true });

const pageTemplate = await readFile(path.join(src, "page.html"), "utf8");
const pages = await readPages();
if (!pages.length) {
  throw new Error("No page JSON files found in public/pages.");
}

for (const page of pages) {
  const html = renderPageHtml(pageTemplate, page);
  const pageDir = path.join(dist, page.slug);
  await mkdir(pageDir, { recursive: true });
  await writeFile(path.join(pageDir, "index.html"), html);
}

await writeFile(path.join(dist, "index.html"), renderPageHtml(pageTemplate, pages[0]));

for (const page of pages) {
  const adminDir = path.join(dist, "admin", page.slug);
  await mkdir(adminDir, { recursive: true });
  await writeFile(path.join(adminDir, "index.html"), await readFile(path.join(src, "admin", "index.html"), "utf8"));
}

console.log(`Built ${pages.length} page${pages.length === 1 ? "" : "s"} to ${path.relative(root, dist)}`);

async function readPages() {
  const names = (await readdir(pagesRoot)).filter((name) => name.endsWith(".json")).sort();
  const pages = [];
  for (const name of names) {
    const slug = name.replace(/\.json$/i, "");
    const json = JSON.parse(await readFile(path.join(pagesRoot, name), "utf8"));
    pages.push({
      slug,
      title: String(json.title || slug),
      description: String(json.description || ""),
    });
  }
  return pages;
}

function renderPageHtml(template, page) {
  return template
    .replaceAll("%PAGE_SLUG%", escapeHtml(page.slug))
    .replaceAll("%PAGE_TITLE%", escapeHtml(page.title))
    .replaceAll("%PAGE_DESCRIPTION%", escapeHtml(page.description));
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
