// Pins the URL allowlist tenant-authored links go through (MDMS sidebar rows,
// landing-page config): in-app paths and http(s)/tel/mailto pass, anything
// that could run script or leave the origin unnoticed collapses to "#".
// Run from digit-ui-esbuild/:  node --test tests/safeHref.test.js

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const fs = require("fs");
const os = require("os");
const esbuild = require("esbuild");

const ENTRY = path.join(__dirname, "../packages/digit-ui-components-v2/src/lib/safeHref.ts");
const OUT = path.join(os.tmpdir(), `safeHref.cjs.${process.pid}.js`);
esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, format: "cjs", platform: "neutral", outfile: OUT });
process.on("exit", () => {
  try {
    fs.unlinkSync(OUT);
  } catch {
    // Best effort; the temp file is process-scoped.
  }
});
const { safeHref } = require(OUT);

test("safeHref: in-app paths and the sidebar's real MDMS rows pass through unchanged", () => {
  assert.equal(safeHref("/digit-ui/citizen/pgr-home"), "/digit-ui/citizen/pgr-home");
  assert.equal(safeHref("/digit-ui/citizen/pgr/complaints?tab=open"), "/digit-ui/citizen/pgr/complaints?tab=open");
  assert.equal(safeHref("#services"), "#services");
});

test("safeHref: external http(s), tel and mailto targets are allowed", () => {
  assert.equal(safeHref("https://bomet.go.ke/services"), "https://bomet.go.ke/services");
  assert.equal(safeHref("HTTP://example.org"), "HTTP://example.org");
  assert.equal(safeHref("tel:0746036036"), "tel:0746036036");
  assert.equal(safeHref("mailto:help@example.org"), "mailto:help@example.org");
  assert.equal(safeHref("www.bomet.go.ke"), "https://www.bomet.go.ke");
});

test("safeHref: script, data and off-origin forms collapse to the inert '#'", () => {
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("JavaScript:alert(1)"), "#");
  assert.equal(safeHref("java\u0000script:alert(1)"), "#");
  assert.equal(safeHref(" \tjavascript:alert(1)"), "#");
  assert.equal(safeHref("data:text/html,<script>alert(1)</script>"), "#");
  assert.equal(safeHref("//attacker.example/digit-ui"), "#");
  assert.equal(safeHref("/\\attacker.example"), "#");
  assert.equal(safeHref("vbscript:msgbox(1)"), "#");
});

test("safeHref: empty and non-string input is inert", () => {
  assert.equal(safeHref(undefined), "#");
  assert.equal(safeHref(""), "#");
  assert.equal(safeHref("   "), "#");
  assert.equal(safeHref(42), "#");
});

test("citizen sidebar: the external-link anchor goes through safeHref", () => {
  const src = fs.readFileSync(
    path.join(__dirname, "../packages/digit-ui-components-v2/src/components/layout/citizen-sidebar.tsx"),
    "utf8"
  );
  assert.ok(/<a href=\{safeHref\(item\.link\)\}/.test(src), "external items must render href={safeHref(item.link)}");
  assert.ok(!/<a href=\{item\.link\}/.test(src), "no anchor may take the MDMS link raw");
});
