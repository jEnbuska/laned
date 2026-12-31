// A CommonJS file that loads the package with import() instead of require:
// TypeScript compiles it to dist/dynamic-import.cjs and leaves the import()
// call as it is
async function main() {
  const { Laned, ops } = await import("@jenbuska/laned");

  const doubled = await Laned(
    [1, 2, 3],
    ops.map((n) => n * 2),
  ).toArray();

  console.log("Doubled, from import():", doubled); // [2, 4, 6]

  if (JSON.stringify(doubled) !== JSON.stringify([2, 4, 6])) {
    throw new Error(
      "A pipeline loaded with import() gave an unexpected result",
    );
  }

  console.log("import() check passed ✓");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
