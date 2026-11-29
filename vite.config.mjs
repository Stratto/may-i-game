import { defineConfig, transformWithEsbuild } from "vite";
import react from "@vitejs/plugin-react";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// The art folder at the root is the one source for images: the app asks for
// "art/..." at run time, and the UI kit links to it too. Copy it into the build
// as-is, and give the service worker a fresh cache name on every build so phones
// pick up the new version without anyone bumping a number by hand.
// One id per build: baked into the app (__BUILD__), written to version.json, and used as the cache name.
// The app compares the two to know a newer version is live (owner, 24 Nov).
const BUILD = Date.now().toString(36);
const shipArt = () => ({
  name: "may-i-ship-art",
  apply: "build",
  closeBundle() {
    cpSync("art", "dist/art", { recursive: true, filter: p => !/(\.DS_Store|_preview)/.test(p) });
    const sw = "dist/sw.js";
    // The built code has a new name every build, so the list of what must be saved for offline is written here.
    const code = readdirSync("dist/assets").map(f => "./assets/" + f);
    writeFileSync(sw, readFileSync(sw, "utf8").replace(/const CACHE = "[^"]*";/, `const CACHE = "mayi-${BUILD}";`)
      .replace(/const CODE = \[\];/, `const CODE = ${JSON.stringify(code)};`)
      .replace(/const ICONS = \[\];/, `const ICONS = ${JSON.stringify(readdirSync("dist/art/icons").filter(f => /\.webp$/.test(f) && !/^medal/.test(f)).map(f => "./art/icons/" + f))};`));
    writeFileSync("dist/version.json", JSON.stringify({ v: BUILD }));
  },
});

// Vite leaves styles written in the page as they are; this takes out their comments and spaces.
const smallStyles = () => ({
  name: "may-i-small-styles",
  apply: "build",
  transformIndexHtml: { order: "post", async handler(html) {
    const parts = html.split(/(<style[^>]*>[\s\S]*?<\/style>)/);
    for (let i = 1; i < parts.length; i += 2) {
      const [, open, css] = /^(<style[^>]*>)([\s\S]*)<\/style>$/.exec(parts[i]);
      parts[i] = open + (await transformWithEsbuild(css, "kit.css", { loader: "css", minifyWhitespace: true, target: "esnext" })).code + "</style>";
    }
    return parts.join("");
  } },
});

export default defineConfig({
  base: "./",
  plugins: [react(), smallStyles(), shipArt()],
  define: { __BUILD__: JSON.stringify(BUILD) },
  build: { outDir: "dist", assetsDir: "assets", sourcemap: false },
});
