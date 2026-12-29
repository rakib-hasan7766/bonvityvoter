// Prints the JavaScript each page downloads (gzipped) and fails when a page is over budget.
// Usage: npm run build && npm run size   (add --strict to exit 1 when over budget)
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";

// Budgets in KB (gzip) of JavaScript needed to open a page. Raise one only on purpose.
const BUDGET_KB = { "/": 200, "/dashboard": 225, "/info": 175 };

const nextDir = path.resolve(".next");
const manifestPath = path.join(nextDir, "app-build-manifest.json");
if (!fs.existsSync(manifestPath)) {
  console.error("Run `npm run build` first.");
  process.exit(2);
}

const gzipCache = new Map();
const gzipKb = (file) => {
  if (!gzipCache.has(file)) {
    gzipCache.set(file, zlib.gzipSync(fs.readFileSync(path.join(nextDir, file))).length / 1024);
  }
  return gzipCache.get(file);
};

const { pages } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
let failed = false;
console.log("Page".padEnd(14) + "JS (gzip)".padStart(12) + "Budget".padStart(10));
for (const [route, files] of Object.entries(pages)) {
  const page = route.replace(/\/page$/, "") || "/";
  if (!(page in BUDGET_KB)) continue;
  const total = [...new Set(files.filter((f) => f.endsWith(".js")))].reduce((sum, f) => sum + gzipKb(f), 0);
  const over = total > BUDGET_KB[page];
  failed ||= over;
  console.log(page.padEnd(14) + `${total.toFixed(0)} KB`.padStart(12) + `${BUDGET_KB[page]} KB`.padStart(10) + (over ? "  OVER" : ""));
}
if (failed && process.argv.includes("--strict")) process.exit(1);
