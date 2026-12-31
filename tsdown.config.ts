import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  // The oldest runtimes the library supports (Node 22.12, Chrome 122, Firefox
  // 131, Safari 18.4) all run ES2022 syntax. The library calls the Iterator
  // helpers and Promise.withResolvers directly, without fallbacks.
  target: "es2022",
  platform: "neutral",
  outDir: "dist",
  dts: true,
  sourcemap: true,
  minify: true,
  outputOptions: { keepNames: true }, // minify would rename the functions
  // Checks package.json's exports, types and files against what was built
  publint: true,
  // Checks that TypeScript resolves the types the way consumers import them,
  // in every resolution mode. The package has this one ES module build, which
  // CommonJS code loads with `require` too: package.json's `exports` gives it
  // under `default`, and every supported Node.js (22.12 and newer) can
  // `require` an ES module. That is the one finding ignored here: Are The
  // Types Wrong reports a CommonJS importer that gets an ES module.
  //
  // `require` works only while no module of the build uses top-level await,
  // so src/ can never use it, and taking `require` away is a breaking change.
  attw: { profile: "strict", ignoreRules: ["cjs-resolves-to-esm"] },
});
