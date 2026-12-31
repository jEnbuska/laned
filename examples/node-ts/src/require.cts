// A CommonJS file: TypeScript compiles it to dist/require.cjs, where this line
// is `const laned = require("@jenbuska/laned")`
import laned = require("@jenbuska/laned");

const { Laned, ops } = laned;

// CommonJS has no top-level await, so the pipeline is awaited in a function
async function main() {
  const doubled = await Laned(
    [1, 2, 3],
    ops.map((n) => n * 2),
  ).toArray();

  console.log("Doubled, from require:", doubled); // [2, 4, 6]

  if (JSON.stringify(doubled) !== JSON.stringify([2, 4, 6])) {
    throw new Error("A pipeline loaded with require gave an unexpected result");
  }

  console.log("require check passed ✓");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
