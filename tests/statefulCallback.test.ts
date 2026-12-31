import { describe, expect, test } from "vitest";
import { Laned, type IStatefulCallback } from "../src/index.ts";
import { later, sources, tracked } from "./utils.ts";

// A callback with state: an operator's callback given as a definition,
// `{ init, maxConcurrent? }`, whose `init` makes the callback once for each
// `Laned(…)`.

/** A mapper that gives what `reducer` has made of the items so far. */
function scan<T, TAcc>(
  reducer: (acc: TAcc, next: T) => TAcc,
  initial: TAcc,
): IStatefulCallback<(next: T) => TAcc> {
  return {
    maxConcurrent: 1,
    init: () => {
      let acc = initial;
      return (next) => (acc = reducer(acc, next));
    },
  };
}

/** A predicate that is true for the first item with each key. */
function distinctBy<T>(
  selector: (next: T) => unknown,
): IStatefulCallback<(next: T) => boolean> {
  return {
    maxConcurrent: 1,
    init: () => {
      const seen = new Set<unknown>();
      return (next) => {
        const key = selector(next);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      };
    },
  };
}

/** A predicate that is true for the first of each item. */
function distinct<T>(): IStatefulCallback<(next: T) => boolean> {
  return distinctBy((next) => next);
}

describe.each(sources)(
  "helpers that return a definition, over a $kind source, with the $runner runner",
  ({ pipe }) => {
    test("scan in map gives the running total", async () => {
      const result = pipe(
        [1, 2, 3, 4, 5, 6],
        Laned.map(scan((sum: number, n: number) => sum + n, 0)),
      );
      expect(await result.toArray()).toEqual([1, 3, 6, 10, 15, 21]);
    });

    test("distinct in filter gives the first of each item", async () => {
      const result = pipe([1, 2, 1, 3, 2], Laned.filter(distinct<number>()));
      expect(await result.toArray()).toEqual([1, 2, 3]);
    });

    test("distinctBy in filter gives the first item with each key", async () => {
      const result = pipe(
        [{ id: 1 }, { id: 2 }, { id: 1 }],
        Laned.filter(distinctBy((user: { id: number }) => user.id)),
      );
      expect(await result.toArray()).toEqual([{ id: 1 }, { id: 2 }]);
    });
  },
);

describe("the state starts again for each Laned(…)", () => {
  test("a plain callback with memory, its operator kept in a variable, goes on where it was", async () => {
    const total = () => {
      let sum = 0;
      return (n: number) => (sum += n);
    };
    const runningTotal = Laned.map(total());
    expect(await Laned([1, 2, 3], runningTotal).toArray()).toEqual([1, 3, 6]);
    expect(await Laned([1, 2, 3], runningTotal).toArray()).toEqual([7, 9, 12]);
  });

  test("map: a definition kept in a variable starts from the beginning", async () => {
    const runningTotal = Laned.map({
      init: () => {
        let sum = 0;
        return (n: number) => (sum += n);
      },
    });
    expect(await Laned([1, 2, 3], runningTotal).toArray()).toEqual([1, 3, 6]);
    expect(await Laned([1, 2, 3], runningTotal).toArray()).toEqual([1, 3, 6]);
  });

  test("filter: a definition kept in a variable starts from the beginning", async () => {
    const firstOfEach = Laned.filter({
      init: () => {
        const seen = new Set<number>();
        return (n: number) => seen.size < seen.add(n).size;
      },
    });
    expect(await Laned([1, 2, 1, 3], firstOfEach).toArray()).toEqual([1, 2, 3]);
    expect(await Laned([1, 2, 1, 3], firstOfEach).toArray()).toEqual([1, 2, 3]);
  });

  test("tap: a definition kept in a variable starts from the beginning", async () => {
    const seen: string[] = [];
    const numbered = Laned.tap({
      init: () => {
        let count = 0;
        return (text: string) => seen.push(`${++count}:${text}`);
      },
    });
    expect(await Laned(["a", "b"], numbered).toArray()).toEqual(["a", "b"]);
    expect(await Laned(["a", "b"], numbered).toArray()).toEqual(["a", "b"]);
    expect(seen).toEqual(["1:a", "2:b", "1:a", "2:b"]);
  });

  test("flatMap: a definition kept in a variable starts from the beginning", async () => {
    const oneMoreEachTime = Laned.flatMap({
      init: () => {
        let count = 0;
        return (text: string) => Array<string>(++count).fill(text);
      },
    });
    const first = await Laned(["a", "b"], oneMoreEachTime).toArray();
    const second = await Laned(["a", "b"], oneMoreEachTime).toArray();
    expect(first).toEqual(["a", "b", "b"]);
    expect(second).toEqual(["a", "b", "b"]);
  });

  test("mapPairwise: a definition kept in a variable starts from the beginning", async () => {
    const climbedSoFar = Laned.mapPairwise({
      init: () => {
        let total = 0;
        return (previous: number, next: number) => (total += next - previous);
      },
    });
    expect(await Laned([1, 2, 4], climbedSoFar).toArray()).toEqual([1, 3]);
    expect(await Laned([1, 2, 4], climbedSoFar).toArray()).toEqual([1, 3]);
  });

  test("takeWhile: a definition kept in a variable starts from the beginning", async () => {
    const whileSumIsUnderSix = Laned.takeWhile({
      init: () => {
        let sum = 0;
        return (n: number) => (sum += n) < 6;
      },
    });
    const first = await Laned([1, 2, 3, 4], whileSumIsUnderSix).toArray();
    const second = await Laned([1, 2, 3, 4], whileSumIsUnderSix).toArray();
    expect(first).toEqual([1, 2]);
    expect(second).toEqual([1, 2]);
  });

  test("takeUntil: a definition kept in a variable starts from the beginning", async () => {
    const untilSumIsSix = Laned.takeUntil({
      init: () => {
        let sum = 0;
        return (n: number) => (sum += n) >= 6;
      },
    });
    const first = await Laned([1, 2, 3, 4], untilSumIsSix).toArray();
    const second = await Laned([1, 2, 3, 4], untilSumIsSix).toArray();
    expect(first).toEqual([1, 2, 3]);
    expect(second).toEqual([1, 2, 3]);
  });

  test("dropWhile: a definition kept in a variable starts from the beginning", async () => {
    const whileSumIsUnderSix = Laned.dropWhile({
      init: () => {
        let sum = 0;
        return (n: number) => (sum += n) < 6;
      },
    });
    const first = await Laned([1, 2, 3, 4], whileSumIsUnderSix).toArray();
    const second = await Laned([1, 2, 3, 4], whileSumIsUnderSix).toArray();
    expect(first).toEqual([3, 4]);
    expect(second).toEqual([3, 4]);
  });

  test("dropUntil: a definition kept in a variable starts from the beginning", async () => {
    const untilSumIsSix = Laned.dropUntil({
      init: () => {
        let sum = 0;
        return (n: number) => (sum += n) >= 6;
      },
    });
    const first = await Laned([1, 2, 3, 4], untilSumIsSix).toArray();
    const second = await Laned([1, 2, 3, 4], untilSumIsSix).toArray();
    expect(first).toEqual([4]);
    expect(second).toEqual([4]);
  });

  test("batch: a definition kept in a variable starts from the beginning", async () => {
    const eachGroupOneLonger = Laned.batch({
      init: () => {
        let size = 1;
        return (group: number[]) => {
          if (group.length < size) return true;
          size++;
          return false;
        };
      },
    });
    const first = await Laned([1, 2, 3, 4, 5, 6], eachGroupOneLonger).toArray();
    const second = await Laned(
      [1, 2, 3, 4, 5, 6],
      eachGroupOneLonger,
    ).toArray();
    expect(first).toEqual([[1], [2, 3], [4, 5, 6]]);
    expect(second).toEqual([[1], [2, 3], [4, 5, 6]]);
  });

  test("a Laned.compose kept in a variable starts from the beginning", async () => {
    const totalsOnce = Laned.compose(
      Laned.map(scan((sum: number, n: number) => sum + n, 0)),
      Laned.filter(distinct()),
    );
    expect(await Laned([1, 0, 2], totalsOnce).toArray()).toEqual([1, 3]);
    expect(await Laned([1, 0, 2], totalsOnce).toArray()).toEqual([1, 3]);
  });

  test("one definition in two operators has a state in each", async () => {
    const everySecondCall: IStatefulCallback<() => boolean> = {
      init: () => {
        let count = 0;
        return () => ++count % 2 === 1;
      },
    };
    const result = Laned(
      ["a", "b", "c", "d"],
      Laned.filter(everySecondCall),
      Laned.map(everySecondCall),
    );
    expect(await result.toArray()).toEqual([true, false]);
  });
});

describe("init is called once for each Laned(…), when that is called", () => {
  const counted = () => {
    const log = { inits: 0 };
    const operator = Laned.map({
      init: () => {
        log.inits++;
        return (n: number) => n * 2;
      },
    });
    return { log, operator };
  };

  test("the operator's own call doesn't call it", () => {
    const { log } = counted();
    expect(log.inits).toBe(0);
  });

  test("Laned(…) calls it, before anything is read", async () => {
    const { log, operator } = counted();
    const { source, log: read } = tracked([1, 2]);
    const pipeline = Laned(source, operator);
    expect(log.inits).toBe(1);
    expect(read.reads).toBe(0);
    expect(await pipeline.toArray()).toEqual([2, 4]);
    expect(log.inits).toBe(1);
  });

  test("with a concurrent of 3 it is still called once: the copies share the callback", async () => {
    const { log, operator } = counted();
    const result = Laned([1, 2, 3, 4], operator, { concurrent: 3 });
    expect(await result.toArray()).toEqual([2, 4, 6, 8]);
    expect(log.inits).toBe(1);
  });

  test("what it throws is thrown by Laned(…), and the source is not read", () => {
    const failing = Laned.map({
      init: (): ((n: number) => number) => {
        throw new Error("no");
      },
    });
    const { source, log } = tracked([1, 2]);
    expect(() => Laned(source, failing)).toThrow("no");
    expect(log.reads).toBe(0);
  });

  test("init is called as the definition's method: one written init() {…} reads its own object with this", async () => {
    const fromTen = {
      start: 10,
      init() {
        let sum = this.start;
        return (n: number) => (sum += n);
      },
    };
    const first = Laned([1, 2, 3], Laned.map(fromTen));
    expect(await first.toArray()).toEqual([11, 13, 16]);
    fromTen.start = 20;
    const second = Laned([1, 2, 3], Laned.map(fromTen));
    expect(await second.toArray()).toEqual([21, 23, 26]);
  });
});

describe("maxConcurrent: how many of the callback's calls run at once", () => {
  // A running total that reads its sum, waits and writes it, and counts the
  // calls that are going on at once.
  const slowTotal = (maxConcurrent?: number) => {
    const calls = { now: 0, most: 0 };
    const definition: IStatefulCallback<(n: number) => Promise<number>> = {
      maxConcurrent,
      init: () => {
        let sum = 0;
        return async (n) => {
          calls.most = Math.max(calls.most, ++calls.now);
          const before = sum;
          await later(undefined, 3);
          calls.now--;
          return (sum = before + n);
        };
      },
    };
    return { calls, definition };
  };
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
  const totals = [1, 3, 6, 10, 15, 21, 28, 36];

  describe("without it: as many as the pipeline has", () => {
    test("one item at a time: one call at once, and the totals", async () => {
      const { calls, definition } = slowTotal();
      const result = Laned(numbers, Laned.map(definition));
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4, many-per-step: four calls at once, which overwrite each other's sum", async () => {
      const { calls, definition } = slowTotal();
      const result = Laned(numbers, Laned.map(definition), { concurrent: 4 });
      expect(await result.toArray()).not.toEqual(totals);
      expect(calls.most).toBe(4);
    });

    test("concurrent 4, unordered: four calls at once", async () => {
      const { calls, definition } = slowTotal();
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "unordered"],
      });
      expect(await result.toArray()).not.toEqual(totals);
      expect(calls.most).toBe(4);
    });

    test("concurrent 4, one-per-step: one call at once, as every operator has there", async () => {
      const { calls, definition } = slowTotal();
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "one-per-step"],
      });
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });
  });

  describe("maxConcurrent: 2", () => {
    test("one item at a time: one call at once, since the pipeline has no more", async () => {
      const { calls, definition } = slowTotal(2);
      const result = Laned(numbers, Laned.map(definition));
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4, many-per-step: two calls at once, and every item is given", async () => {
      const { calls, definition } = slowTotal(2);
      const result = Laned(numbers, Laned.map(definition), { concurrent: 4 });
      expect(await result.toArray()).toHaveLength(8);
      expect(calls.most).toBe(2);
    });

    test("concurrent 4, unordered: two calls at once, and every item is given", async () => {
      const { calls, definition } = slowTotal(2);
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "unordered"],
      });
      expect(await result.toArray()).toHaveLength(8);
      expect(calls.most).toBe(2);
    });

    test("concurrent 4, one-per-step: one call at once", async () => {
      const { calls, definition } = slowTotal(2);
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "one-per-step"],
      });
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4: the other operators of the pipeline keep their four calls at once", async () => {
      const { calls, definition } = slowTotal(2);
      const loading = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.map(async (n) => {
          loading.most = Math.max(loading.most, ++loading.now);
          await later(undefined, 3);
          loading.now--;
          return n;
        }),
        Laned.map(definition),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toHaveLength(8);
      expect(loading.most).toBe(4);
      expect(calls.most).toBe(2);
    });
  });

  describe("maxConcurrent: 4, above the pipeline's concurrent", () => {
    test("concurrent 2, many-per-step: two calls at once, the pipeline's", async () => {
      const { calls, definition } = slowTotal(4);
      const result = Laned(numbers, Laned.map(definition), { concurrent: 2 });
      expect(await result.toArray()).toHaveLength(8);
      expect(calls.most).toBe(2);
    });
  });

  describe("maxConcurrent: 1", () => {
    test("one item at a time: one call at once, and the totals", async () => {
      const { calls, definition } = slowTotal(1);
      const result = Laned(numbers, Laned.map(definition));
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4, many-per-step: one call at once, and the totals", async () => {
      const { calls, definition } = slowTotal(1);
      const result = Laned(numbers, Laned.map(definition), { concurrent: 4 });
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4, unordered: one call at once, and the totals", async () => {
      const { calls, definition } = slowTotal(1);
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "unordered"],
      });
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });

    test("concurrent 4, one-per-step: one call at once, and the totals", async () => {
      const { calls, definition } = slowTotal(1);
      const result = Laned(numbers, Laned.map(definition), {
        concurrent: [4, "one-per-step"],
      });
      expect(await result.toArray()).toEqual(totals);
      expect(calls.most).toBe(1);
    });
  });

  describe("an operator that has one copy anyway", () => {
    test("takeWhile, concurrent 4, with maxConcurrent: 3: one call at once", async () => {
      const calls = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.takeWhile({
          maxConcurrent: 3,
          init: () => async (n: number) => {
            calls.most = Math.max(calls.most, ++calls.now);
            await later(undefined, 3);
            calls.now--;
            return n < 5;
          },
        }),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toEqual([1, 2, 3, 4]);
      expect(calls.most).toBe(1);
    });

    test("takeUntil, concurrent 4, with maxConcurrent: 3: one call at once", async () => {
      const calls = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.takeUntil({
          maxConcurrent: 3,
          init: () => async (n: number) => {
            calls.most = Math.max(calls.most, ++calls.now);
            await later(undefined, 3);
            calls.now--;
            return n >= 5;
          },
        }),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toEqual([1, 2, 3, 4, 5]);
      expect(calls.most).toBe(1);
    });

    test("dropWhile, concurrent 4, with maxConcurrent: 3: one call at once", async () => {
      const calls = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.dropWhile({
          maxConcurrent: 3,
          init: () => async (n: number) => {
            calls.most = Math.max(calls.most, ++calls.now);
            await later(undefined, 3);
            calls.now--;
            return n < 5;
          },
        }),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toEqual([5, 6, 7, 8]);
      expect(calls.most).toBe(1);
    });

    test("dropUntil, concurrent 4, with maxConcurrent: 3: one call at once", async () => {
      const calls = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.dropUntil({
          maxConcurrent: 3,
          init: () => async (n: number) => {
            calls.most = Math.max(calls.most, ++calls.now);
            await later(undefined, 3);
            calls.now--;
            return n >= 5;
          },
        }),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toEqual([6, 7, 8]);
      expect(calls.most).toBe(1);
    });

    test("batch, concurrent 4, with maxConcurrent: 3: one call at once", async () => {
      const calls = { now: 0, most: 0 };
      const result = Laned(
        numbers,
        Laned.batch({
          maxConcurrent: 3,
          init: () => async (group: number[]) => {
            calls.most = Math.max(calls.most, ++calls.now);
            await later(undefined, 3);
            calls.now--;
            return group.length < 2;
          },
        }),
        { concurrent: 4 },
      );
      expect(await result.toArray()).toEqual([
        [1, 2],
        [3, 4],
        [5, 6],
        [7, 8],
      ]);
      expect(calls.most).toBe(1);
    });
  });
});

describe("a definition that is wrong", () => {
  const wrong = (definition: unknown) => definition as IStatefulCallback<any>;

  test("an object with no init is a TypeError where it is written", () => {
    const create = () => Laned.map(wrong({}));
    expect(create).toThrow(TypeError);
    expect(create).toThrow(
      "map(mapper): mapper must be a function, but got [object Object]",
    );
  });

  test("an init that is no function is a TypeError where it is written", () => {
    const create = () => Laned.filter(wrong({ init: 5 }));
    expect(create).toThrow(TypeError);
    expect(create).toThrow(
      "filter(predicate.init): predicate.init must be a function, but got 5",
    );
  });

  test("a maxConcurrent of 0 is a RangeError where it is written", () => {
    const create = () =>
      Laned.tap(wrong({ init: () => () => true, maxConcurrent: 0 }));
    expect(create).toThrow(RangeError);
    expect(create).toThrow(
      "tap(callback): callback.maxConcurrent must be an integer from 1 to 50, but got 0",
    );
  });

  test("a maxConcurrent of 51, one more than a pipeline's concurrent can be, is a RangeError where it is written", () => {
    const create = () =>
      Laned.map(wrong({ init: () => () => true, maxConcurrent: 51 }));
    expect(create).toThrow(RangeError);
    expect(create).toThrow(
      "map(mapper): mapper.maxConcurrent must be an integer from 1 to 50, but got 51",
    );
  });

  test("a maxConcurrent that is a fraction is a RangeError where it is written", () => {
    const create = () =>
      Laned.mapPairwise(wrong({ init: () => () => true, maxConcurrent: 1.5 }));
    expect(create).toThrow(RangeError);
    expect(create).toThrow(
      "mapPairwise(mapper): mapper.maxConcurrent must be an integer from 1 to 50, but got 1.5",
    );
  });

  test("a maxConcurrent that is a string is a RangeError where it is written", () => {
    const create = () =>
      Laned.filter(wrong({ init: () => () => true, maxConcurrent: "2" }));
    expect(create).toThrow(RangeError);
    expect(create).toThrow(
      'filter(predicate): predicate.maxConcurrent must be an integer from 1 to 50, but got "2"',
    );
  });

  test("takeWhile, which has one copy anyway, refuses a wrong maxConcurrent too", () => {
    const create = () =>
      Laned.takeWhile(wrong({ init: () => () => true, maxConcurrent: 0 }));
    expect(create).toThrow(RangeError);
    expect(create).toThrow(
      "takeWhile(predicate): predicate.maxConcurrent must be an integer from 1 to 50, but got 0",
    );
  });

  test("an init that returns no function is a TypeError when Laned(…) is called, and the source is not read", () => {
    const operator = Laned.flatMap(wrong({ init: () => 5 }));
    const { source, log } = tracked([1, 2]);
    const create = () => Laned(source, operator);
    expect(create).toThrow(TypeError);
    expect(create).toThrow(
      "flatMap(mapper.init()): mapper.init() must be a function, but got 5",
    );
    expect(log.reads).toBe(0);
  });
});

describe("a resolver takes a function, not a definition", () => {
  test("every with a definition is a type error, and rejects with a TypeError", async () => {
    // @ts-expect-error a resolver's callback is a function only
    const result = Laned([1, 2, 3]).every(distinct<number>());
    await expect(result).rejects.toThrow(
      "every(predicate): predicate must be a function, but got [object Object]",
    );
  });

  test("what the definition's init returns is the resolver's callback: are the items all different", async () => {
    const repeated = Laned([1, 2, 2, 3]).every(distinct<number>().init());
    expect(await repeated).toBe(false);
    const different = Laned([1, 2, 3]).every(distinct<number>().init());
    expect(await different).toBe(true);
  });
});
