import { describe, expect, test } from "vitest";
import { Laned, ops, compose } from "../../src/index.ts";

// Large inputs through a whole pipeline (`pnpm test:perf`).

function* naturals(count: number) {
  for (let n = 1; n <= count; n++) yield n;
}

describe("large datasets", () => {
  test("a million items with nothing to await", async () => {
    const result = await Laned(
      naturals(1_000_000),
      ops.map((n) => n * 2),
      ops.filter((n) => n % 3 === 0),
      ops.flatMap((n) => [n, n]),
      ops.batch((acc) => acc.length < 100),
      ops.map((group) => group.length),
    ).sumBy((size) => size);
    expect(result).toBe(666_666);
  });

  test("a hundred thousand items awaited one at a time", async () => {
    const result = await Laned(
      naturals(100_000),
      ops.map((n) => Promise.resolve(n)),
      ops.filter((n) => n % 2 === 0),
    ).count();
    expect(result).toBe(50_000);
  });

  test("fifty thousand items through a concurrent block", async () => {
    const result = await Laned(
      naturals(50_000),
      compose(
        compose.of(),
        ops.map((n) => Promise.resolve(n)),
      ),
      { concurrent: [10, "unordered"] },
    ).sumBy((n) => n);
    expect(result).toBe((50_000 * 50_001) / 2);
  });

  test("a deep pipeline of thirty operators", async () => {
    const increment = () => ops.map((n: number) => n + 1);
    const pipeline = Laned as unknown as (...args: unknown[]) => {
      toArray(): Promise<number[]>;
    };
    const result = await pipeline(
      naturals(10_000),
      ...Array.from({ length: 30 }, increment),
    ).toArray();
    expect(result.at(0)).toBe(31);
    expect(result.at(-1)).toBe(10_030);
  });
});
