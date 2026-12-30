// Run after npm run export:ledger. Supply a path to check a transferred copy.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(process.argv[2] ?? "output/ledger/examples/ledger.html", "utf8");
if (html.includes('data-start="purchase"')) {
  assert.match(html, /<title>CREASE · 采购单录入<\/title>/);
  for (const title of ["提交采购单", "费用对账", "门店周排班", "项目台账"]) assert.ok(html.includes(title), title);
} else assert.match(html, /<title>CREASE · 项目台账<\/title>/);
assert.match(html, /<script\b[^>]*type="module"/);
assert.match(html, /<style\b/);
assert.match(html, /纸桥地图/);
assert.match(html, /data:font\/woff2;base64,/);
assert.doesNotMatch(html, /<(script|img|iframe)\b[^>]*\ssrc=["'](?!data:)|<link\b[^>]*href=["'](?!data:)/i);
for (const [, ref] of html.matchAll(/url\(\s*["']?([^)"']+)/g)) {
  assert.match(ref.slice(0, 60), /^(data:|#)/, "CSS dependency outside the file");
}
console.log("PASS: ledger entry, sample, scripts, styles and embedded fonts");
