import { describe, expect, expectTypeOf, test } from "vitest";
import {
  Laned,
  ops,
  compose,
  type ICreateOperator,
  type ILaned,
  type ILanedPipeline,
  type ILanedOperator,
  type IStatefulCallback,
} from "../src/index.ts";
import { later } from "./utils.ts";

// The types of Laned(source, …operators, options?): what each operator's
// callback gets with no annotation, and what the pipeline and its resolvers
// give. The pipelines do run, but the assertions are on their types.

const { signal } = new AbortController();
const promisedWords = Promise.resolve(["a"]);
const load = async (url: string) => ({ ok: true, size: url.length });
async function* asyncNumbers() {
  yield 1;
}

describe("the source", () => {
  test("an iterable gives a pipeline of its items", () => {
    expectTypeOf(Laned([1, 2])).toEqualTypeOf<ILanedPipeline<number>>();
    expectTypeOf(Laned(new Set(["a"]))).toEqualTypeOf<ILanedPipeline<string>>();
    expectTypeOf(Laned([1, 2]).toArray()).toEqualTypeOf<Promise<number[]>>();
  });

  test("an iterator gives one too", () => {
    const generator = (function* () {
      yield 1;
    })();
    expectTypeOf(Laned(generator)).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("an async iterable too, but not a Promise of a source", () => {
    expectTypeOf(Laned(asyncNumbers())).toEqualTypeOf<ILanedPipeline<number>>();
    // @ts-expect-error A Promise is not a source: the caller awaits it.
    expect(() => Laned(promisedWords)).toThrow(TypeError);
    expectTypeOf(
      Laned(
        asyncNumbers(),
        ops.map((n) => n.toFixed()),
      ).toArray(),
    ).toEqualTypeOf<Promise<string[]>>();
  });
});

describe("operators", () => {
  test("each callback gets what the operator before it gives", () => {
    const result = Laned(
      [1, 2, 3],
      ops.map((n) => n * 2),
      ops.filter((n) => n > 2),
      ops.take(2),
      ops.map((n, index) => `${index}:${n.toFixed(1)}`),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a mapper's Promise<T> gives T", () => {
    const result = Laned(
      [1, 2],
      ops.map((n) => Promise.resolve(n)),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    const either = Laned(
      [1, 2],
      ops.map((n) => (n > 1 ? n : Promise.resolve(String(n)))),
    );
    expectTypeOf(either).toEqualTypeOf<ILanedPipeline<number | string>>();
    const pairs = Laned(
      [1, 2],
      ops.mapPairwise(async (a, b) => a < b),
    );
    expectTypeOf(pairs).toEqualTypeOf<ILanedPipeline<boolean>>();
  });

  test("flatMap gives T for a Promise of its items, and for items that are one", () => {
    const promised = Laned(
      [1, 2],
      ops.flatMap(async (n) => [String(n)]),
    );
    expectTypeOf(promised).toEqualTypeOf<ILanedPipeline<string>>();
    const items = Laned(
      [1, 2],
      ops.flatMap((n) => [Promise.resolve(n)]),
    );
    expectTypeOf(items).toEqualTypeOf<ILanedPipeline<number>>();
    const flat = Laned([[Promise.resolve(1)]], ops.flat());
    expectTypeOf(flat).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("flatMap gives T for async iterables and iterators, with every Promise awaited", () => {
    const generated = Laned(
      [1, 2],
      ops.flatMap(async function* (n) {
        yield String(n);
      }),
    );
    expectTypeOf(generated).toEqualTypeOf<ILanedPipeline<string>>();
    const promised = Laned(
      [1, 2],
      ops.flatMap(async (n) =>
        (async function* () {
          yield n;
        })(),
      ),
    );
    expectTypeOf(promised).toEqualTypeOf<ILanedPipeline<number>>();
    const iterable = {} as AsyncIterable<Promise<Promise<string>>>;
    expectTypeOf(ops.flatMap((_n: number) => iterable)).toEqualTypeOf<
      ICreateOperator<number, string>
    >();
    const iterator = {} as AsyncIterator<Promise<boolean>>;
    expectTypeOf(ops.flatMap(async (_n: number) => iterator)).toEqualTypeOf<
      ICreateOperator<number, boolean>
    >();
  });

  test("the operator after a Promise<T> gets T, and its callback needs no annotation", () => {
    const result = Laned(
      [1, 2],
      ops.map((n) => Promise.resolve(String(n))),
      ops.map((text) => text.length),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a source's Promise<T> gives T", () => {
    const result = Laned([Promise.resolve(1), 2]);
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    const taken = Laned([Promise.resolve("a")], ops.take(1));
    expectTypeOf(taken).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("filter and tap take an async callback, and give the item's type", () => {
    const result = Laned(
      ["a"],
      ops.filter(async (text) => text.length > 0),
      ops.tap(async (text) => text.trim()),
      ops.take(1),
      ops.map((text) => text.length),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a type guard narrows the items", () => {
    const result = Laned(
      [1, "a", null],
      ops.filter((item): item is string => typeof item === "string"),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("the operators that change the items' type", () => {
    expectTypeOf(Laned([[1, 2], [3]], ops.flat())).toEqualTypeOf<
      ILanedPipeline<number>
    >();
    expectTypeOf(
      Laned(
        [1, 2],
        ops.flatMap((n) => [String(n)]),
      ),
    ).toEqualTypeOf<ILanedPipeline<string>>();
    expectTypeOf(
      Laned(
        [1, 2],
        ops.mapPairwise((previous, next) => previous + next > 2),
      ),
    ).toEqualTypeOf<ILanedPipeline<boolean>>();
    expectTypeOf(
      Laned(
        [1, 2],
        ops.batch((acc) => acc.length < 2),
      ),
    ).toEqualTypeOf<ILanedPipeline<[number, ...number[]]>>();
  });

  test("the operators that keep the items' type", () => {
    const result = Laned(
      ["a", "b"],
      ops.drop(1),
      ops.dropLast(1),
      ops.takeWhile((text) => text.length > 0),
      ops.takeUntil((text) => text.length > 9),
      ops.dropWhile((text) => text.length > 9),
      ops.dropUntil((text) => text.length > 0),
      ops.tap((text) => text.toUpperCase()),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("an operator kept in a variable takes its type from its callback", () => {
    const toText = ops.map((n: number) => String(n));
    expectTypeOf(toText).toEqualTypeOf<ICreateOperator<number, string>>();
    expectTypeOf(Laned([1], toText)).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("map's type has what its mapper resolves to, which the next one reads", () => {
    const load = ops.map(async (n: number) => String(n));
    expectTypeOf(load).toEqualTypeOf<ICreateOperator<number, string>>();
    const result = Laned(
      [1],
      load,
      ops.tap((text) => expectTypeOf(text).toEqualTypeOf<string>()),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    // The last one's too, for the pipeline's items and for a composed one.
    expectTypeOf(Laned([1], load)).toEqualTypeOf<ILanedPipeline<string>>();
    const block = compose(load);
    expectTypeOf(block).toEqualTypeOf<ICreateOperator<number, string>>();
    expectTypeOf(Laned([1], block, { concurrent: 2 })).toEqualTypeOf<
      ILanedPipeline<string>
    >();
  });

  test("thirty operators, with the options after them", () => {
    const increment = () => ops.map((n: number) => n + 1);
    const result = Laned(
      [1],
      ...([
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
      ] as const),
      ...([
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
        increment(),
      ] as const),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => n + 1),
      ops.map((n) => String(n)),
      { signal },
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });
});

describe("the exported types", () => {
  test("ILaned is the function, and ILanedPipeline what it returns", () => {
    expectTypeOf(Laned).toEqualTypeOf<ILaned>();
    const pipe: ILaned = Laned;
    const pipeline: ILanedPipeline<number> = pipe([1]);
    expectTypeOf(pipeline.toArray()).toEqualTypeOf<Promise<number[]>>();
  });
});

describe("the exports: Laned, ops and compose", () => {
  test("ops has the operators that take a pipeline's items, and nothing else", () => {
    expect(Object.keys(ops).sort()).toEqual([
      "batch",
      "drop",
      "dropLast",
      "dropUntil",
      "dropWhile",
      "filter",
      "flat",
      "flatMap",
      "map",
      "mapPairwise",
      "take",
      "takeUntil",
      "takeWhile",
      "tap",
    ]);
  });

  test("an operator of ops is what a pipeline takes", async () => {
    const double = ops.map((n: number) => n * 2);
    expectTypeOf(double).toEqualTypeOf<ICreateOperator<number, number>>();
    expect(await Laned([1, 2], double).toArray()).toEqual([2, 4]);
  });

  test("compose is an export of its own, and not an operator of ops", async () => {
    const doubleTwice = compose(
      ops.map((n: number) => n * 2),
      ops.map((n) => n * 2),
    );
    expectTypeOf(doubleTwice).toEqualTypeOf<ICreateOperator<number, number>>();
    expect(await Laned([1, 2], doubleTwice).toArray()).toEqual([4, 8]);
    expectTypeOf(ops).not.toHaveProperty("compose");
    expect("compose" in ops).toBe(false);
  });

  test("Laned is the function alone, with no operator on it", () => {
    expect(Object.keys(Laned)).toEqual([]);
    expectTypeOf(Laned).not.toHaveProperty("map");
    expect("map" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("filter");
    expect("filter" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("tap");
    expect("tap" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("take");
    expect("take" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("takeWhile");
    expect("takeWhile" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("takeUntil");
    expect("takeUntil" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("drop");
    expect("drop" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("dropWhile");
    expect("dropWhile" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("dropUntil");
    expect("dropUntil" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("dropLast");
    expect("dropLast" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("flat");
    expect("flat" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("flatMap");
    expect("flatMap" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("mapPairwise");
    expect("mapPairwise" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("batch");
    expect("batch" in Laned).toBe(false);
    expectTypeOf(Laned).not.toHaveProperty("compose");
    expect("compose" in Laned).toBe(false);
  });
});

describe("compose", () => {
  test("its operators get their types from the pipeline around it", () => {
    const result = Laned(
      ["a", "b"],
      ops.map((url) => url.trim()),
      compose(
        ops.map((url) => load(url)),
        ops.filter((response) => response.ok),
        ops.map((response) => response.size),
      ),
      ops.map((size) => size / 1024),
      { concurrent: 2 },
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a block of operators that give no Promise keeps its types", () => {
    const result = Laned([1], compose(ops.map((n) => String(n))), {
      concurrent: 2,
    });
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("needs an operator", async () => {
    // @ts-expect-error nothing to compose
    const empty: ICreateOperator<number> = compose();
    // @ts-expect-error nothing to compose
    const idle: ICreateOperator<number> = compose();
    // They still give the items on, as a pipeline with no operators does.
    expect(
      await Laned([1, 2], empty, idle, { concurrent: 2 }).toArray(),
    ).toEqual([1, 2]);
  });

  test("takes what its first operator takes and gives what its last one gives", () => {
    const block = compose(
      ops.map(load),
      ops.map((response) => response.size),
    );
    expectTypeOf(block).toEqualTypeOf<ICreateOperator<string, number>>();
    expectTypeOf(Laned(["a"], block, { concurrent: 2 })).toEqualTypeOf<
      ILanedPipeline<number>
    >();
    // @ts-expect-error the block takes strings
    Laned([1], block, { concurrent: 2 });
  });

  test("takes no options: they are the pipeline's", () => {
    const block = compose(
      ops.map((n: number) => String(n)),
      ops.map((text) => text.length > 1),
    );
    expectTypeOf(block).toEqualTypeOf<ICreateOperator<number, boolean>>();
    const toText = ops.map((n: number) => String(n));
    expect(() =>
      // @ts-expect-error `concurrent` is the pipeline's
      compose(toText, { concurrent: 2 }),
    ).toThrow("it takes only operators");
    Laned([1], compose(toText), {
      concurrent: [2, "unordered"],
      signal,
    });
  });

  test("a block in a block, and an operator after a block", () => {
    const nested = Laned(
      ["a"],
      compose(
        compose(ops.map((url) => load(url))),
        ops.map((response) => response.size),
      ),
      { concurrent: 3 },
    );
    expectTypeOf(nested).toEqualTypeOf<ILanedPipeline<number>>();
    const resolved = Laned(
      ["a"],
      compose(ops.map((url) => load(url))),
      ops.map((response) => response.size),
      { concurrent: 2 },
    );
    expectTypeOf(resolved).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a type guard and an async predicate in a block", () => {
    const isText = (item: unknown): item is string => typeof item === "string";
    const result = Laned(
      ["a", 1],
      compose(
        ops.filter(isText),
        ops.filter(async (text) => text.length > 0),
      ),
      { concurrent: 3 },
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("operators that don't fit each other are rejected", () => {
    const toText = ops.map((n: number) => String(n));
    // @ts-expect-error the operator before gives strings
    compose(toText, toText);
  });
});

describe("compose.of", () => {
  type User = { name: string; active: boolean };
  const users: User[] = [
    { name: "Ada", active: true },
    { name: "Bob", active: false },
  ];
  const toDouble = (n: number) => n * 2;
  const getName = (item: { name: string }) => item.name;

  describe("first in a composable kept in a variable, it says what the composable takes", () => {
    test("inline callbacks get its type", async () => {
      const activeNames = compose(
        compose.of<User>(),
        ops.filter((user) => user.active),
        ops.map((user) => user.name),
        ops.take(3),
      );
      expectTypeOf(activeNames).toEqualTypeOf<ICreateOperator<User, string>>();
      const result = Laned(users, activeNames);
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
      expect(await result.toArray()).toEqual(["Ada"]);
    });

    test("an operator with no callback comes right after it", async () => {
      const firstActiveNames = compose(
        compose.of<User>(),
        ops.take(3),
        ops.filter((user) => user.active),
        ops.map((user) => user.name),
      );
      expectTypeOf(firstActiveNames).toEqualTypeOf<
        ICreateOperator<User, string>
      >();
      expect(await Laned(users, firstActiveNames).toArray()).toEqual(["Ada"]);
    });

    test("callbacks are passed by name", async () => {
      const doubledText = compose(
        compose.of<number>(),
        ops.map(toDouble),
        ops.map(String),
      );
      expectTypeOf(doubledText).toEqualTypeOf<
        ICreateOperator<number, string>
      >();
      expect(await Laned([1, 2], doubledText).toArray()).toEqual(["2", "4"]);
    });

    test("the callback after it, written inline, takes more than it says", async () => {
      const names = compose(
        compose.of<User>(),
        ops.map((item: { name: string }) => item.name),
      );
      expectTypeOf(names).toEqualTypeOf<ICreateOperator<User, string>>();
      expect(await Laned(users, names).toArray()).toEqual(["Ada", "Bob"]);
    });

    test("the callback after it, passed by name, takes more than it says", async () => {
      const names = compose(compose.of<User>(), ops.map(getName));
      expectTypeOf(names).toEqualTypeOf<ICreateOperator<User, string>>();
      expect(await Laned(users, names).toArray()).toEqual(["Ada", "Bob"]);
    });

    test("the callback after it, passed by name, takes any", async () => {
      const texts = compose(compose.of<number>(), ops.map(String));
      expectTypeOf(texts).toEqualTypeOf<ICreateOperator<number, string>>();
      expect(await Laned([1, 2], texts).toArray()).toEqual(["1", "2"]);
    });

    test("an operator that gives its items on gets a callback by name that takes more", async () => {
      const seen: unknown[] = [];
      const truthy = compose(
        compose.of<number>(),
        ops.filter(Boolean),
        ops.tap((n) => seen.push(n)),
      );
      expectTypeOf(truthy).toEqualTypeOf<ICreateOperator<number, number>>();
      expect(await Laned([0, 1, 2], truthy).toArray()).toEqual([1, 2]);
      expect(seen).toEqual([1, 2]);
    });

    test("a generic function is passed by name", async () => {
      const identity = <T>(value: T) => value;
      const same = compose(compose.of<User>(), ops.map(identity));
      expectTypeOf(same).toEqualTypeOf<ICreateOperator<User, User>>();
      expect(await Laned(users, same).toArray()).toEqual(users);
    });
  });

  describe("with no type, it takes the type of the items where it is written", () => {
    test("first in a composable that is the first operator of a pipeline", async () => {
      const result = Laned(
        users,
        compose(
          compose.of(),
          ops.filter((user) => user.active),
          ops.map((user) => user.name),
          ops.take(3),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
      expect(await result.toArray()).toEqual(["Ada"]);
    });

    test("first in a composable in the middle of a pipeline, after a map", async () => {
      const result = Laned(
        [1, 2],
        ops.map((n) => ({ name: String(n), active: n > 1 })),
        compose(
          compose.of(),
          ops.filter((user) => user.active),
          ops.map((user) => user.name),
        ),
        ops.map((name) => name.length),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
      expect(await result.toArray()).toEqual([1]);
    });

    test("first in a composable inside another composable", async () => {
      const nameLengths = compose(
        compose.of<User>(),
        ops.filter((user) => user.active),
        compose(
          compose.of(),
          ops.map((user) => user.name),
          ops.map((name) => name.length),
        ),
        ops.map((length) => length + 1),
      );
      expectTypeOf(nameLengths).toEqualTypeOf<ICreateOperator<User, number>>();
      expect(await Laned(users, nameLengths).toArray()).toEqual([4]);
    });

    test("first in a composable in a pipeline, with callbacks passed by name", async () => {
      const result = Laned(
        [1, 2],
        compose(compose.of(), ops.map(toDouble), ops.map(String)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
      expect(await result.toArray()).toEqual(["2", "4"]);
    });

    test("first in a composable that goes into a variable with the operator's type", async () => {
      const activeNames: ICreateOperator<User, string> = compose(
        compose.of(),
        ops.filter((user) => user.active),
        ops.map((user) => user.name),
      );
      expect(await Laned(users, activeNames).toArray()).toEqual(["Ada"]);
    });

    test("as the first operator of a pipeline", async () => {
      const result = Laned(
        users,
        compose.of(),
        ops.map((user) => user.name),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
      expect(await result.toArray()).toEqual(["Ada", "Bob"]);
    });

    test("between two operators of a pipeline", async () => {
      const result = Laned(
        users,
        ops.filter((user) => user.active),
        compose.of(),
        ops.map((user) => user.name),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
      expect(await result.toArray()).toEqual(["Ada"]);
    });
  });

  describe("alone, it is an operator that gives the items on", () => {
    test("by itself it is an operator from its type to its type", () => {
      expectTypeOf(compose.of<User>()).toEqualTypeOf<
        ICreateOperator<User, User>
      >();
    });

    test("as the only operator of a composable kept in a variable", async () => {
      const everyUser = compose(compose.of<User>());
      expectTypeOf(everyUser).toEqualTypeOf<ICreateOperator<User, User>>();
      const result = Laned(users, everyUser);
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<User>>();
      expect(await result.toArray()).toEqual(users);
    });

    test("as the only operator of a composable in a pipeline, with no type", async () => {
      const result = Laned(users, compose(compose.of()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<User>>();
      expect(await result.toArray()).toEqual(users);
    });

    test("as the only operator of a pipeline", async () => {
      const result = Laned(users, compose.of<User>());
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<User>>();
      expect(await result.toArray()).toEqual(users);
    });

    test("twice in a composable", async () => {
      const names = compose(
        compose.of<User>(),
        compose.of<User>(),
        ops.map((user) => user.name),
      );
      expectTypeOf(names).toEqualTypeOf<ICreateOperator<User, string>>();
      expect(await Laned(users, names).toArray()).toEqual(["Ada", "Bob"]);
    });
  });

  describe("it is optional", () => {
    test("a composable without it takes what its first operator takes", async () => {
      const doubledText = compose(ops.map(toDouble), ops.map(String));
      expectTypeOf(doubledText).toEqualTypeOf<
        ICreateOperator<number, string>
      >();
      expect(await Laned([1, 2], doubledText).toArray()).toEqual(["2", "4"]);
    });

    test("in the middle of a composable it takes what the operator before it gives", async () => {
      const doubledPlusOne = compose(
        ops.map((n: number) => n * 2),
        compose.of<number>(),
        ops.map((n) => n + 1),
      );
      expectTypeOf(doubledPlusOne).toEqualTypeOf<
        ICreateOperator<number, number>
      >();
      expect(await Laned([1, 2], doubledPlusOne).toArray()).toEqual([3, 5]);
    });
  });

  describe("with no type and nothing to take it from, it is unknown", () => {
    test("inline callbacks after it get unknown", () => {
      const untyped = compose(
        compose.of(),
        ops.map((item) => item),
        ops.tap((item) => expectTypeOf(item).toEqualTypeOf<unknown>()),
      );
      expectTypeOf(untyped).toEqualTypeOf<ICreateOperator<unknown, unknown>>();
    });

    test("alone in a composable", () => {
      const untyped = compose(compose.of());
      expectTypeOf(untyped).toEqualTypeOf<ICreateOperator<unknown, unknown>>();
    });
  });

  describe("what is refused", () => {
    test("a type that isn't the pipeline's items', first in a composable", () => {
      Laned(
        [1, 2],
        // @ts-expect-error the pipeline has numbers
        compose(
          compose.of<string>(),
          ops.map((text) => text.length),
        ),
      );
    });

    test("a type that isn't the pipeline's items', as an operator of the pipeline", () => {
      // @ts-expect-error the pipeline has users
      Laned(users, compose.of<string>());
    });

    test("an operator after it that takes something else, with its callback written inline", () => {
      compose(
        // @ts-expect-error the operator after it takes numbers: TypeScript reports two operators that don't fit on the earlier one (#35)
        compose.of<string>(),
        ops.map((n: number) => n * 2),
      );
    });

    test("an operator after it that takes something else, with its callback passed by name", () => {
      // @ts-expect-error the composable takes strings
      compose(compose.of<string>(), ops.map(toDouble));
    });

    test("in the middle of a composable, a type the operator before it doesn't give", () => {
      compose(
        // @ts-expect-error it gives numbers, and what is after it says strings: TypeScript reports two operators that don't fit on the earlier one (#35)
        ops.map((n: number) => n * 2),
        compose.of<string>(),
        ops.map((text) => text),
      );
    });

    test("with no type in a pipeline of strings, before an operator for numbers", () => {
      Laned(
        ["a"],
        // @ts-expect-error the pipeline has strings
        compose(compose.of(), ops.map(toDouble)),
      );
    });

    test("compose.of without its call", () => {
      expect(() =>
        compose(
          // @ts-expect-error compose.of is called: compose.of<User>()
          compose.of<User>,
          ops.map((user: User) => user.name),
        ),
      ).not.toThrow(); // it is a function, so compose takes it for an operator: only its type says otherwise
    });
  });
});

describe("options", () => {
  test("come last, after any number of operators", () => {
    expectTypeOf(Laned([1], { signal })).toEqualTypeOf<
      ILanedPipeline<number>
    >();
    expectTypeOf(
      Laned(
        [1],
        ops.map((n) => String(n)),
        {},
      ),
    ).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("are rejected anywhere else, and so is an unknown option", () => {
    const double = ops.map((n: number) => n * 2);
    // @ts-expect-error options before an operator
    expect(() => Laned([1], { signal }, double)).toThrow(TypeError);
    // @ts-expect-error not an option
    Laned([1], ops.take(1), { sginal: signal });
  });
});

describe("resolvers", () => {
  const numbers = () => Laned([1, 2]);
  const asyncWords = () => Laned(asyncNumbers(), ops.map(String));

  test("each gives a Promise", () => {
    expectTypeOf(numbers().toSet()).toEqualTypeOf<Promise<Set<number>>>();
    expectTypeOf(asyncWords().toSet()).toEqualTypeOf<Promise<Set<string>>>();
    expectTypeOf(numbers().count()).toEqualTypeOf<Promise<number>>();
    expectTypeOf(asyncWords().count()).toEqualTypeOf<Promise<number>>();
    expectTypeOf(numbers().consume()).toEqualTypeOf<Promise<void>>();
    expectTypeOf(asyncWords().consume()).toEqualTypeOf<Promise<void>>();
  });

  test("first, last, find, minBy and maxBy say when they can give nothing", () => {
    expectTypeOf(numbers().first()).toEqualTypeOf<
      Promise<number | undefined>
    >();
    expectTypeOf(numbers().first("none")).toEqualTypeOf<
      Promise<number | string>
    >();
    expectTypeOf(numbers().last()).toEqualTypeOf<Promise<number | undefined>>();
    expectTypeOf(numbers().find((n) => n > 1)).toEqualTypeOf<
      Promise<number | undefined>
    >();
    expectTypeOf(numbers().minBy((n) => n)).toEqualTypeOf<Promise<number>>();
    expectTypeOf(numbers().maxBy((n) => n, null)).toEqualTypeOf<
      Promise<number | null>
    >();
  });

  test("reduce takes its result's type from the initial value", () => {
    expectTypeOf(numbers().reduce((acc, n) => acc + n)).toEqualTypeOf<
      Promise<number>
    >();
    expectTypeOf(numbers().reduce((acc, n) => acc + n, "")).toEqualTypeOf<
      Promise<string>
    >();
    expectTypeOf(
      asyncWords().reduce((acc, text) => acc + text.length, 0),
    ).toEqualTypeOf<Promise<number>>();
  });

  test("a resolver's callback can't return a Promise", async () => {
    // What a sync callback returns is taken as it is.
    await numbers().find((n) => n > 1);
    await numbers().some((n) => n);
    await numbers().every((n) => n > 0 || undefined);
    await numbers().forEach((n) => void n);
    await numbers().forEach((n) => n);
    // @ts-expect-error an async predicate
    await numbers().find(async (n) => n > 1);
    // @ts-expect-error an async predicate
    await numbers().some(async (n) => n > 1);
    // @ts-expect-error a predicate that returns a Promise
    await numbers().every((n) => Promise.resolve(n > 1));
    // @ts-expect-error an async callback
    await numbers().forEach(async (n) => void n);
    // @ts-expect-error an async reducer
    await numbers().reduce(async (acc, n) => (await acc) + n, 0);
    const zero = Promise.resolve(0);
    // @ts-expect-error an async reducer, with a Promise to start from
    await numbers().reduce(async (acc, n) => (await acc) + n, zero);
    // @ts-expect-error an async selector
    await numbers().sumBy(async (n) => n);
    // @ts-expect-error an async selector
    await numbers().minBy(async (n) => n);
    // @ts-expect-error an async key selector
    await numbers().groupBy(async (n) => n);
  });

  test("takeWhile, takeUntil, dropWhile, dropUntil and batch take a predicate that returns a boolean", () => {
    Laned(
      [1, 2],
      ops.takeWhile((n) => n < 2),
    );
    Laned(
      [1, 2],
      ops.batch((group, next) => group.length < 2 && next > 0),
    );
    // An async predicate is awaited.
    ops.takeWhile(async (n: number) => n < 2);
    // @ts-expect-error a predicate that doesn't return a boolean
    ops.takeWhile((n: number) => n);
    ops.takeUntil(async (n: number) => n < 2);
    // @ts-expect-error a predicate that doesn't return a boolean
    ops.takeUntil((n: number) => n);
    ops.dropWhile(async (n: number) => n < 2);
    // @ts-expect-error a predicate that doesn't return a boolean
    ops.dropWhile((n: number) => n);
    ops.dropUntil(async (n: number) => n < 2);
    // @ts-expect-error a predicate that doesn't return a boolean
    ops.dropUntil((n: number) => n);
    ops.batch(async (group: number[]) => group.length < 2);
    // @ts-expect-error a predicate that doesn't return a boolean
    ops.batch((group: number[]) => group.length);
  });

  test("a group of batch is never empty", () => {
    const groups = Laned(
      [1, 2, 3],
      // Its first item is a number, not `number | undefined`.
      ops.batch((group, next) => group[0] + 1 === next),
    );
    expectTypeOf(groups).toEqualTypeOf<ILanedPipeline<[number, ...number[]]>>();
  });

  test("groupBy names the groups it was given", async () => {
    const parity = (n: number) => (n % 2 === 0 ? "even" : "odd");
    expectTypeOf(numbers().groupBy(parity)).toEqualTypeOf<
      Promise<Partial<Record<"even" | "odd", number[]>>>
    >();
    expectTypeOf(
      (await numbers().groupBy(parity, ["even"])).even,
    ).toEqualTypeOf<number[]>();
  });
});

describe("a callback with state: a definition, { init, maxConcurrent? }", () => {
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
  function distinctBy<T>(
    selector: (next: T) => unknown,
  ): IStatefulCallback<(next: T) => boolean> {
    return {
      init: () => {
        const seen = new Set<unknown>();
        return (next) => seen.size < seen.add(selector(next)).size;
      },
    };
  }
  const isString = (item: unknown): item is string => typeof item === "string";

  test("written inline, its callback gets the items' type from the source", () => {
    const result = Laned(
      [1, 2],
      ops.map({
        init: () => {
          let sum = 0;
          return (n, index) => String((sum += n + index));
        },
      }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a helper written inline gets its types from the source too", () => {
    const totals = Laned([1, 2], ops.map(scan((sum, n) => sum + n, 0)));
    expectTypeOf(totals).toEqualTypeOf<ILanedPipeline<number>>();
    const texts = Laned(
      [1, 2],
      ops.map(scan((text, n) => text + n.toFixed(), "")),
    );
    expectTypeOf(texts).toEqualTypeOf<ILanedPipeline<string>>();
    const users = Laned([{ id: 1 }], ops.filter(distinctBy((user) => user.id)));
    expectTypeOf(users).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
  });

  test("a generic function passed by name is still inferred, as before", () => {
    const result = Laned([1, 2], ops.map(later));
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a callback that returns a Promise<T> gives T", () => {
    const result = Laned(
      ["a"],
      ops.map({ init: () => async (text) => text.length }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a callback that is a type guard narrows, in filter and in takeWhile", () => {
    const filtered = Laned(
      [1, "a", null],
      ops.filter({
        init:
          () =>
          (item): item is string =>
            typeof item === "string",
      }),
    );
    expectTypeOf(filtered).toEqualTypeOf<ILanedPipeline<string>>();
    const byName = Laned([1, "a", null], ops.filter({ init: () => isString }));
    expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<string>>();
    const taken = Laned(
      [1, "a", null],
      ops.takeWhile({ init: () => isString }),
    );
    expectTypeOf(taken).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("the operators that keep the items' type", () => {
    const result = Laned(
      ["a", "b"],
      ops.filter({ init: () => (text) => text.length > 0 }),
      ops.tap({ init: () => (text) => text.toUpperCase() }),
      ops.takeWhile({ init: () => async (text) => text.length > 0 }),
      ops.takeUntil({ init: () => async (text) => text.length > 9 }),
      ops.dropWhile({ init: () => async (text) => text.length > 9 }),
      ops.dropUntil({ init: () => async (text) => text.length > 0 }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("the operators that change the items' type", () => {
    expectTypeOf(
      Laned([1, 2], ops.flatMap({ init: () => (n) => [String(n)] })),
    ).toEqualTypeOf<ILanedPipeline<string>>();
    expectTypeOf(
      Laned(
        [1, 2],
        ops.mapPairwise({ init: () => (previous, next) => previous < next }),
      ),
    ).toEqualTypeOf<ILanedPipeline<boolean>>();
    expectTypeOf(
      Laned(
        [1, 2],
        ops.batch({ init: () => (group, next) => group[0] === next }),
      ),
    ).toEqualTypeOf<ILanedPipeline<[number, ...number[]]>>();
  });

  test("an operator kept in a variable takes its type from the definition's callback", () => {
    const toText = ops.map({ init: () => (n: number) => String(n) });
    expectTypeOf(toText).toEqualTypeOf<ICreateOperator<number, string>>();
    expectTypeOf(Laned([1], toText)).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("in a compose it gets its types from the pipeline around it", () => {
    const result = Laned(
      [1, 2],
      compose(
        ops.map(scan((sum, n) => sum + n, 0)),
        ops.filter({ init: () => (total) => total > 1 }),
      ),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("a definition that doesn't fit is rejected", () => {
    expect(() =>
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.map({ init: () => (n: number) => n + 1 }),
      ),
    ).not.toThrow();
    expect(() =>
      // @ts-expect-error maxConcurrent is a number
      ops.map({ init: () => (n: number) => n, maxConcurrent: "2" }),
    ).toThrow(RangeError);
    // @ts-expect-error init returns the callback, and is not the callback
    expect(() => ops.map({ init: (n: number) => n })).not.toThrow();
  });
});

describe("tap with an assertion function", () => {
  function assertIsString(value: unknown): asserts value is string {
    if (typeof value !== "string") {
      throw new TypeError(`not a string: ${value}`);
    }
  }
  function assertIsDefined<T>(value: T): asserts value is NonNullable<T> {
    if (value === null || value === undefined) {
      throw new TypeError("not defined");
    }
  }

  test("passed by name, it narrows the items", () => {
    const result = Laned([1, "a", null], ops.tap(assertIsString));
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("written inline, it narrows the items", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap((item): asserts item is string => {
        if (typeof item !== "string") {
          throw new TypeError(`not a string: ${item}`);
        }
      }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a definition whose init returns one by name narrows the items", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap({ init: () => assertIsString }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a definition whose init returns one written inline narrows the items", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap({
        maxConcurrent: 1,
        init:
          () =>
          (item): asserts item is string => {
            if (typeof item !== "string") {
              throw new TypeError(`not a string: ${item}`);
            }
          },
      }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("the operator after it gets the narrowed type, with no annotation", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap(assertIsString),
      ops.map((text) => text.toUpperCase()),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a generic one passed by name narrows what the source gives", () => {
    const result = Laned([1, "a", null], ops.tap(assertIsDefined));
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number | string>>();
  });

  test("a generic one in a definition narrows what the source gives", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap({ init: () => assertIsDefined }),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number | string>>();
  });

  test("in a compose the operator after it gets the narrowed type", () => {
    const result = Laned(
      [1, "a", null],
      compose(
        ops.tap(assertIsString),
        ops.map((text) => text.length),
      ),
    );
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
  });

  test("over items that are already of its type, the type stays", () => {
    const result = Laned(["a"], ops.tap(assertIsString));
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("kept in a variable, it reads what the assertion takes and gives what it asserts", () => {
    const strings = ops.tap(assertIsString);
    expectTypeOf(strings).toEqualTypeOf<ICreateOperator<unknown, string>>();
    const defined = ops.tap({ init: () => assertIsString });
    expectTypeOf(defined).toEqualTypeOf<ICreateOperator<unknown, string>>();
    expectTypeOf(Laned([1, "a", null], strings)).toEqualTypeOf<
      ILanedPipeline<string>
    >();
  });

  test("an assertion with no type narrows nothing", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap((item): asserts item => {
        if (!item) {
          throw new TypeError(`falsy: ${item}`);
        }
      }),
    );
    expectTypeOf(result).toEqualTypeOf<
      ILanedPipeline<number | string | null>
    >();
  });

  test("a plain callback written inline still gives the items' type", () => {
    const block = Laned(
      ["a"],
      ops.tap((text) => {
        text.trim();
      }),
    );
    expectTypeOf(block).toEqualTypeOf<ILanedPipeline<string>>();
    const expression = Laned(
      ["a"],
      ops.tap((text) => text.trim()),
    );
    expectTypeOf(expression).toEqualTypeOf<ILanedPipeline<string>>();
    const indexed = Laned(
      ["a"],
      ops.tap((text, index) => text.at(index)),
    );
    expectTypeOf(indexed).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("an async callback written inline still gives the items' type", () => {
    const result = Laned(
      [1, "a", null],
      ops.tap(async (item) => assertIsString(item)),
    );
    expectTypeOf(result).toEqualTypeOf<
      ILanedPipeline<number | string | null>
    >();
  });

  test("a plain definition written inline still gives the items' type", () => {
    const plain = Laned(["a"], ops.tap({ init: () => (text) => text.trim() }));
    expectTypeOf(plain).toEqualTypeOf<ILanedPipeline<string>>();
    const counting = Laned(
      ["a"],
      ops.tap({
        maxConcurrent: 1,
        init: () => {
          let length = 0;
          return (text, index) => (length += text.length + index);
        },
      }),
    );
    expectTypeOf(counting).toEqualTypeOf<ILanedPipeline<string>>();
    const awaited = Laned(
      ["a"],
      ops.tap({ init: () => async (text) => text.trim(), maxConcurrent: 2 }),
    );
    expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a generic function passed by name still gives the items' type", () => {
    const result = Laned(["a"], ops.tap(later));
    expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    const defined = Laned(["a"], ops.tap({ init: () => later }));
    expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<string>>();
  });

  test("a plain callback kept in a variable still takes its type from its parameter", () => {
    const plain = ops.tap((n: number) => n);
    expectTypeOf(plain).toEqualTypeOf<ICreateOperator<number>>();
    const defined = ops.tap({ init: () => (n: number) => n });
    expectTypeOf(defined).toEqualTypeOf<ICreateOperator<number>>();
  });

  test("a callback that doesn't take the items is still rejected", () => {
    Laned(
      ["a"],
      // @ts-expect-error the source gives strings
      ops.tap((n: number) => n),
    );
    Laned(
      ["a"],
      // @ts-expect-error the source gives strings
      ops.tap({ init: () => (n: number) => n }),
    );
  });
});

describe("a callback passed by name that takes more than the items", () => {
  type Sized = { length: number }; // named, since expectTypeOf tells two `{ length: number }` written out in one tuple apart
  function log(value: unknown): void {
    void value;
  }
  function isLong(value: Sized): boolean {
    return value.length > 1;
  }
  function sameLength(group: Sized[], next: Sized): boolean {
    return group[0]?.length === next.length;
  }
  function isPositive(n: number): boolean {
    return n > 0;
  }
  function ascending(group: number[], next: number): boolean {
    return group.every((n) => n < next);
  }
  function isTruthy<T>(value: T): boolean {
    return Boolean(value);
  }
  function sameAsFirst<T>(group: T[], next: T): boolean {
    return group[0] === next;
  }
  function assertIsStringOrNumber(
    value: unknown,
  ): asserts value is string | number {
    if (typeof value !== "string" && typeof value !== "number") {
      throw new TypeError(`neither a string nor a number: ${value}`);
    }
  }
  function assertIsAnswer(text: string): asserts text is "yes" | "no" {
    if (text !== "yes" && text !== "no") {
      throw new TypeError(`not an answer: ${text}`);
    }
  }
  function assertIsDefined<T>(value: T): asserts value is NonNullable<T> {
    if (value === null || value === undefined) {
      throw new TypeError("not defined");
    }
  }
  const isString = (item: unknown): item is string => typeof item === "string";
  function isStringOrNumber(value: unknown): value is string | number {
    return typeof value === "string" || typeof value === "number";
  }
  function isSized(value: unknown): value is Sized {
    return typeof value === "string" || Array.isArray(value);
  }
  function isAnswer(text: string): text is "yes" | "no" {
    return text === "yes" || text === "no";
  }
  function isDefined<T>(value: T): value is NonNullable<T> {
    return value !== null && value !== undefined;
  }
  function collecting(): IStatefulCallback<(next: unknown) => void> {
    return {
      init: () => {
        const seen: unknown[] = [];
        return (next) => void seen.push(next);
      },
    };
  }
  function firstTime(): IStatefulCallback<(next: unknown) => boolean> {
    return {
      maxConcurrent: 1,
      init: () => {
        const seen = new Set<unknown>();
        return (next) => seen.size < seen.add(next).size;
      },
    };
  }
  function sameAsLast(): IStatefulCallback<
    (group: unknown[], next: unknown) => boolean
  > {
    return { init: () => (group, next) => group.at(-1) === next };
  }

  describe("tap", () => {
    test("console.log by name keeps the items' type", () => {
      const result = Laned(["a"], ops.tap(console.log));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("console.log in a definition keeps the items' type", () => {
      const result = Laned(["a"], ops.tap({ init: () => console.log }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a function that takes unknown, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.tap(log));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a function that takes unknown, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.tap({ init: () => log }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.tap((item: unknown) => void item),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.tap(collecting()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.tap(log),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.tap({ init: () => log }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.tap(log),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.tap(log);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<unknown>>();
      const defined = ops.tap({ init: () => log });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<unknown>>();
      expectTypeOf(Laned(["a"], byName)).toEqualTypeOf<
        ILanedPipeline<unknown>
      >();
    });

    test("an assertion that asserts more than the items, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.tap(assertIsStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("an assertion that asserts more than the items, in a definition, keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.tap({ init: () => assertIsStringOrNumber }),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("an assertion whose parameter has a type still narrows the items", () => {
      const byName = Laned(["a"], ops.tap(assertIsAnswer));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
      const defined = Laned(["a"], ops.tap({ init: () => assertIsAnswer }));
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
    });

    test("an assertion whose parameter has a type, kept in a variable, still narrows", () => {
      const byName = ops.tap(assertIsAnswer);
      expectTypeOf(byName).toEqualTypeOf<
        ICreateOperator<string, "yes" | "no">
      >();
      const defined = ops.tap({ init: () => assertIsAnswer });
      expectTypeOf(defined).toEqualTypeOf<
        ICreateOperator<string, "yes" | "no">
      >();
      expectTypeOf(Laned(["a"], byName)).toEqualTypeOf<
        ILanedPipeline<"yes" | "no">
      >();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const waiting = ops.tap(later);
      expectTypeOf(waiting).toExtend<ICreateOperator<string>>();
      expectTypeOf(waiting).toExtend<ICreateOperator<number>>();
      const defined = ops.tap(assertIsDefined);
      expectTypeOf(defined).toExtend<ICreateOperator<string | null, string>>();
    });

    test("one by name that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.tap(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.tap({ init: () => isPositive }),
      );
    });
  });

  describe("filter", () => {
    test("Boolean by name keeps the items' type", () => {
      const result = Laned(["a"], ops.filter(Boolean));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("Boolean in a definition keeps the items' type", () => {
      const result = Laned(["a"], ops.filter({ init: () => Boolean }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("Boolean by name keeps every type of a mixed source: it is no type guard", () => {
      const result = Laned([1, "a", null], ops.filter(Boolean));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<number | string | null>
      >();
    });

    test("Boolean in a definition keeps every type of a mixed source", () => {
      const result = Laned([1, "a", null], ops.filter({ init: () => Boolean }));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<number | string | null>
      >();
    });

    test("a predicate that takes less than a string, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.filter(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate that takes less than a string, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.filter({ init: () => isLong }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.filter((item: unknown) => Boolean(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.filter(firstTime()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.filter(isLong),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.filter({ init: () => isLong }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.filter(isLong),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard passed by name still narrows the items", () => {
      const result = Laned([1, "a", null], ops.filter(isString));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, by name, keeps the items' type, as natively", () => {
      const native = ["a", "b"].filter(isStringOrNumber);
      expectTypeOf(native).toEqualTypeOf<string[]>();
      const helper = ["a", "b"].values().filter(isStringOrNumber).toArray();
      expectTypeOf(helper).toEqualTypeOf<string[]>();
      const result = Laned(["a", "b"], ops.filter(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, in a definition, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.filter({ init: () => isStringOrNumber }),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard written inline, with a type on its parameter, of more than the items keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.filter(
          (item: unknown): item is string | number => typeof item !== "object",
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of an object type that strings fit, by name, keeps the items' type, as natively", () => {
      const native = ["a", "b"].filter(isSized);
      expectTypeOf(native).toEqualTypeOf<string[]>();
      const result = Laned(["a", "b"], ops.filter(isSized));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than a part of the items, by name, takes no type away and adds none, as natively", () => {
      const native = ["a", null].filter(isStringOrNumber);
      expectTypeOf(native).toEqualTypeOf<(string | null)[]>();
      const result = Laned(["a", null], ops.filter(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | null>>();
    });

    test("a type guard of more than a part of the items, in a definition, takes no type away and adds none", () => {
      const result = Laned(
        ["a", null],
        ops.filter({ init: () => isStringOrNumber }),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | null>>();
    });

    test("the operator after a type guard of more than the items, by name, reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a", "b"],
        ops.filter(isStringOrNumber),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after a type guard of more than the items, in a definition, reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a", "b"],
        ops.filter({ init: () => isStringOrNumber }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, in a compose, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        compose(
          ops.filter(isStringOrNumber),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, after another operator, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.map((text) => text.toUpperCase()),
        ops.filter(isStringOrNumber),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of some of the items' types, and of more, still narrows to those it guards, as natively", () => {
      const native = [1, "a", null].filter(isStringOrNumber);
      expectTypeOf(native).toEqualTypeOf<(string | number)[]>();
      const byName = Laned([1, "a", null], ops.filter(isStringOrNumber));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<string | number>>();
      const defined = Laned(
        [1, "a", null],
        ops.filter({ init: () => isStringOrNumber }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("a type guard whose parameter has the items' type still narrows them", () => {
      const byName = Laned(["yes", "maybe"], ops.filter(isAnswer));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
      const defined = Laned(
        ["yes", "maybe"],
        ops.filter({ init: () => isAnswer }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
    });

    test("a generic type guard by name still narrows the items", () => {
      const byName = Laned([1, "a", null], ops.filter(isDefined));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<string | number>>();
      const defined = Laned(
        [1, "a", null],
        ops.filter({ init: () => isDefined }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("over a source of unknown, a type guard by name still narrows the items", () => {
      const unknowns: unknown[] = [1, "a", null];
      const result = Laned(unknowns, ops.filter(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("a type guard kept in a variable still takes its types from the guard", () => {
      const wide = ops.filter(isStringOrNumber);
      expectTypeOf(wide).toEqualTypeOf<
        ICreateOperator<unknown, string | number>
      >();
      const typed = ops.filter(isAnswer);
      expectTypeOf(typed).toEqualTypeOf<
        ICreateOperator<string, "yes" | "no">
      >();
      const generic = ops.filter(isDefined);
      expectTypeOf(generic).toExtend<ICreateOperator<string | null, string>>();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        [{ id: 1 }],
        ops.filter((user) => user.id > 0),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const awaited = Laned(
        [{ id: 1 }],
        ops.filter(async (user, index) => user.id > index),
      );
      expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const defined = Laned(
        [{ id: 1 }],
        ops.filter({ init: () => (user) => user.id > 0 }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.filter(isLong);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<Sized>>();
      const defined = ops.filter({ init: () => isLong });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<Sized>>();
      const inline = ops.filter((n: number) => n > 0);
      expectTypeOf(inline).toEqualTypeOf<ICreateOperator<number>>();
      const guard = ops.filter(isString);
      expectTypeOf(guard).toEqualTypeOf<ICreateOperator<unknown, string>>();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.filter(isTruthy);
      expectTypeOf(kept).toExtend<ICreateOperator<string>>();
      expectTypeOf(kept).toExtend<ICreateOperator<number>>();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.filter((n: number) => n > 0),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.filter(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.filter({ init: () => isPositive }),
      );
    });
  });

  describe("takeWhile", () => {
    test("a predicate that takes less than a string, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeWhile(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate that takes less than a string, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeWhile({ init: () => isLong }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.takeWhile((item: unknown) => Boolean(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeWhile(firstTime()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.takeWhile(isLong),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.takeWhile({ init: () => isLong }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.takeWhile(isLong),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard passed by name still narrows the items", () => {
      const result = Laned([1, "a", null], ops.takeWhile(isString));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, by name, keeps the items' type", () => {
      const result = Laned(["a", "b"], ops.takeWhile(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, in a definition, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.takeWhile({ init: () => isStringOrNumber }),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard written inline, with a type on its parameter, of more than the items keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.takeWhile(
          (item: unknown): item is string | number => typeof item !== "object",
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of an object type that strings fit, by name, keeps the items' type", () => {
      const result = Laned(["a", "b"], ops.takeWhile(isSized));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than a part of the items, by name, takes no type away and adds none", () => {
      const result = Laned(["a", null], ops.takeWhile(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | null>>();
    });

    test("a type guard of more than a part of the items, in a definition, takes no type away and adds none", () => {
      const result = Laned(
        ["a", null],
        ops.takeWhile({ init: () => isStringOrNumber }),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | null>>();
    });

    test("the operator after a type guard of more than the items, by name, reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a", "b"],
        ops.takeWhile(isStringOrNumber),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after a type guard of more than the items, in a definition, reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a", "b"],
        ops.takeWhile({ init: () => isStringOrNumber }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, in a compose, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        compose(
          ops.takeWhile(isStringOrNumber),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of more than the items, after another operator, keeps the items' type", () => {
      const result = Laned(
        ["a", "b"],
        ops.map((text) => text.toUpperCase()),
        ops.takeWhile(isStringOrNumber),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard of some of the items' types, and of more, still narrows to those it guards", () => {
      const byName = Laned([1, "a", null], ops.takeWhile(isStringOrNumber));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<string | number>>();
      const defined = Laned(
        [1, "a", null],
        ops.takeWhile({ init: () => isStringOrNumber }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("a type guard whose parameter has the items' type still narrows them", () => {
      const byName = Laned(["yes", "maybe"], ops.takeWhile(isAnswer));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
      const defined = Laned(
        ["yes", "maybe"],
        ops.takeWhile({ init: () => isAnswer }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<"yes" | "no">>();
    });

    test("a generic type guard by name still narrows the items", () => {
      const byName = Laned([1, "a", null], ops.takeWhile(isDefined));
      expectTypeOf(byName).toEqualTypeOf<ILanedPipeline<string | number>>();
      const defined = Laned(
        [1, "a", null],
        ops.takeWhile({ init: () => isDefined }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("over a source of unknown, a type guard by name still narrows the items", () => {
      const unknowns: unknown[] = [1, "a", null];
      const result = Laned(unknowns, ops.takeWhile(isStringOrNumber));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string | number>>();
    });

    test("a type guard kept in a variable still takes its types from the guard", () => {
      const wide = ops.takeWhile(isStringOrNumber);
      expectTypeOf(wide).toEqualTypeOf<
        ICreateOperator<unknown, string | number>
      >();
      const typed = ops.takeWhile(isAnswer);
      expectTypeOf(typed).toEqualTypeOf<
        ICreateOperator<string, "yes" | "no">
      >();
      const generic = ops.takeWhile(isDefined);
      expectTypeOf(generic).toExtend<ICreateOperator<string | null, string>>();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        [{ id: 1 }],
        ops.takeWhile((user) => user.id > 0),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const awaited = Laned(
        [{ id: 1 }],
        ops.takeWhile(async (user, index) => user.id > index),
      );
      expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const defined = Laned(
        [{ id: 1 }],
        ops.takeWhile({ init: () => (user) => user.id > 0 }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.takeWhile(isLong);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<Sized>>();
      const defined = ops.takeWhile({ init: () => isLong });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<Sized>>();
      const inline = ops.takeWhile((n: number) => n > 0);
      expectTypeOf(inline).toEqualTypeOf<ICreateOperator<number>>();
      const guard = ops.takeWhile(isString);
      expectTypeOf(guard).toEqualTypeOf<ICreateOperator<unknown, string>>();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.takeWhile(isTruthy);
      expectTypeOf(kept).toExtend<ICreateOperator<string>>();
      expectTypeOf(kept).toExtend<ICreateOperator<number>>();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeWhile((n: number) => n > 0),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeWhile(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeWhile({ init: () => isPositive }),
      );
    });
  });

  describe("takeUntil", () => {
    test("a predicate that takes less than a string, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeUntil(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate that takes less than a string, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeUntil({ init: () => isLong }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.takeUntil((item: unknown) => Boolean(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.takeUntil(firstTime()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.takeUntil(isLong),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.takeUntil({ init: () => isLong }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.takeUntil(isLong),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate written inline that TypeScript reads as a type guard narrows nothing either", () => {
      const result = Laned(
        [1, "a", null],
        ops.takeUntil((item) => typeof item === "string"),
      );
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("Boolean passed by name keeps the items' type", () => {
      const result = Laned([0, 1, 2], ops.takeUntil(Boolean));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });

    test("in a generic function, a predicate written inline gets the type parameter", () => {
      function through<T>(items: T[]) {
        return Laned(
          items,
          ops.takeUntil((item) => Boolean(item)),
        );
      }
      expectTypeOf(through(["a"])).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard passed by name narrows nothing: takeUntil gives items it is falsy for too", () => {
      const result = Laned([1, "a", null], ops.takeUntil(isString));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        [{ id: 1 }],
        ops.takeUntil((user) => user.id > 0),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const awaited = Laned(
        [{ id: 1 }],
        ops.takeUntil(async (user, index) => user.id > index),
      );
      expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const defined = Laned(
        [{ id: 1 }],
        ops.takeUntil({ init: () => (user) => user.id > 0 }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.takeUntil(isLong);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<Sized>>();
      const defined = ops.takeUntil({ init: () => isLong });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<Sized>>();
      const inline = ops.takeUntil((n: number) => n > 0);
      expectTypeOf(inline).toEqualTypeOf<ICreateOperator<number>>();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.takeUntil(isTruthy);
      expectTypeOf(kept).toExtend<ICreateOperator<string>>();
      expectTypeOf(kept).toExtend<ICreateOperator<number>>();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeUntil((n: number) => n > 0),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeUntil(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.takeUntil({ init: () => isPositive }),
      );
    });
  });

  describe("dropWhile", () => {
    test("a predicate that takes less than a string, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropWhile(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate that takes less than a string, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropWhile({ init: () => isLong }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.dropWhile((item: unknown) => Boolean(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropWhile(firstTime()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.dropWhile(isLong),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.dropWhile({ init: () => isLong }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.dropWhile(isLong),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate written inline that TypeScript reads as a type guard narrows nothing either", () => {
      const result = Laned(
        [1, "a", null],
        ops.dropWhile((item) => typeof item === "string"),
      );
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("Boolean passed by name keeps the items' type", () => {
      const result = Laned([0, 1, 2], ops.dropWhile(Boolean));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });

    test("in a generic function, a predicate written inline gets the type parameter", () => {
      function through<T>(items: T[]) {
        return Laned(
          items,
          ops.dropWhile((item) => Boolean(item)),
        );
      }
      expectTypeOf(through(["a"])).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard passed by name narrows nothing: dropWhile gives items it is falsy for too", () => {
      const result = Laned([1, "a", null], ops.dropWhile(isString));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        [{ id: 1 }],
        ops.dropWhile((user) => user.id > 0),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const awaited = Laned(
        [{ id: 1 }],
        ops.dropWhile(async (user, index) => user.id > index),
      );
      expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const defined = Laned(
        [{ id: 1 }],
        ops.dropWhile({ init: () => (user) => user.id > 0 }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.dropWhile(isLong);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<Sized>>();
      const defined = ops.dropWhile({ init: () => isLong });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<Sized>>();
      const inline = ops.dropWhile((n: number) => n > 0);
      expectTypeOf(inline).toEqualTypeOf<ICreateOperator<number>>();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.dropWhile(isTruthy);
      expectTypeOf(kept).toExtend<ICreateOperator<string>>();
      expectTypeOf(kept).toExtend<ICreateOperator<number>>();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropWhile((n: number) => n > 0),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropWhile(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropWhile({ init: () => isPositive }),
      );
    });
  });

  describe("dropUntil", () => {
    test("a predicate that takes less than a string, by name, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropUntil(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate that takes less than a string, in a definition, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropUntil({ init: () => isLong }));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a callback written inline with a type on its parameter keeps the items' type", () => {
      const result = Laned(
        ["a"],
        ops.dropUntil((item: unknown) => Boolean(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a definition a helper returns, with its type fixed, keeps the items' type", () => {
      const result = Laned(["a"], ops.dropUntil(firstTime()));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one by name reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.dropUntil(isLong),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.dropUntil({ init: () => isLong }),
        ops.map((text) => text.toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it keeps the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.dropUntil(isLong),
          ops.map((text) => text.toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate written inline that TypeScript reads as a type guard narrows nothing either", () => {
      const result = Laned(
        [1, "a", null],
        ops.dropUntil((item) => typeof item === "string"),
      );
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("Boolean passed by name keeps the items' type", () => {
      const result = Laned([0, 1, 2], ops.dropUntil(Boolean));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });

    test("in a generic function, a predicate written inline gets the type parameter", () => {
      function through<T>(items: T[]) {
        return Laned(
          items,
          ops.dropUntil((item) => Boolean(item)),
        );
      }
      expectTypeOf(through(["a"])).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a type guard passed by name narrows nothing: dropUntil gives items it is falsy for too", () => {
      const result = Laned([1, "a", null], ops.dropUntil(isString));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<string | number | null>
      >();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        [{ id: 1 }],
        ops.dropUntil((user) => user.id > 0),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const awaited = Laned(
        [{ id: 1 }],
        ops.dropUntil(async (user, index) => user.id > index),
      );
      expectTypeOf(awaited).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
      const defined = Laned(
        [{ id: 1 }],
        ops.dropUntil({ init: () => (user) => user.id > 0 }),
      );
      expectTypeOf(defined).toEqualTypeOf<ILanedPipeline<{ id: number }>>();
    });

    test("kept in a variable, it still takes its type from its parameter", () => {
      const byName = ops.dropUntil(isLong);
      expectTypeOf(byName).toEqualTypeOf<ICreateOperator<Sized>>();
      const defined = ops.dropUntil({ init: () => isLong });
      expectTypeOf(defined).toEqualTypeOf<ICreateOperator<Sized>>();
      const inline = ops.dropUntil((n: number) => n > 0);
      expectTypeOf(inline).toEqualTypeOf<ICreateOperator<number>>();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.dropUntil(isTruthy);
      expectTypeOf(kept).toExtend<ICreateOperator<string>>();
      expectTypeOf(kept).toExtend<ICreateOperator<number>>();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropUntil((n: number) => n > 0),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropUntil(isPositive),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.dropUntil({ init: () => isPositive }),
      );
    });
  });

  describe("batch", () => {
    test("a predicate that takes less than strings, by name, gives groups of the items' type", () => {
      const result = Laned(["a"], ops.batch(sameLength));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
    });

    test("a predicate that takes less than strings, in a definition, gives groups of the items' type", () => {
      const result = Laned(["a"], ops.batch({ init: () => sameLength }));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
    });

    test("a callback written inline with a type on its parameter gives groups of the items' type", () => {
      const result = Laned(
        ["a"],
        ops.batch((group: unknown[], next: unknown) => group[0] === next),
      );
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
    });

    test("a definition a helper returns, with its type fixed, gives groups of the items' type", () => {
      const result = Laned(["a"], ops.batch(sameAsLast()));
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
    });

    test("the operator after one by name reads groups of the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.batch(sameLength),
        ops.map((group) => group[0].toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("the operator after one in a definition reads groups of the items' type, with no annotation", () => {
      const result = Laned(
        ["a"],
        ops.batch({ init: () => sameLength }),
        ops.map((group) => group[0].toUpperCase()),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("in a compose it gives groups of the items' type", () => {
      const result = Laned(
        ["a"],
        compose(
          ops.batch(sameLength),
          ops.map((group) => group[0].toUpperCase()),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate written inline still gets the items' type", () => {
      const sync = Laned(
        ["a"],
        ops.batch((group, next) => group[0].length === next.length),
      );
      expectTypeOf(sync).toEqualTypeOf<ILanedPipeline<[string, ...string[]]>>();
      const awaited = Laned(
        ["a"],
        ops.batch(async (group, next, index) => group[index] === next.trim()),
      );
      expectTypeOf(awaited).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
      const defined = Laned(
        ["a"],
        ops.batch({ init: () => (group, next) => group[0] === next.trim() }),
      );
      expectTypeOf(defined).toEqualTypeOf<
        ILanedPipeline<[string, ...string[]]>
      >();
    });

    test("kept in a variable, it still takes its type from its parameters", () => {
      const byName = ops.batch(sameLength);
      expectTypeOf(byName).toEqualTypeOf<
        ICreateOperator<Sized, [Sized, ...Sized[]]>
      >();
      const defined = ops.batch({ init: () => sameLength });
      expectTypeOf(defined).toEqualTypeOf<
        ICreateOperator<Sized, [Sized, ...Sized[]]>
      >();
      const inline = ops.batch((group: number[]) => group.length < 2);
      expectTypeOf(inline).toEqualTypeOf<
        ICreateOperator<number, [number, ...number[]]>
      >();
    });

    test("a generic function by name, kept in a variable, is still an operator for any items", () => {
      const kept = ops.batch(sameAsFirst);
      expectTypeOf(kept).toExtend<
        ICreateOperator<string, [string, ...string[]]>
      >();
      expectTypeOf(kept).toExtend<
        ICreateOperator<number, [number, ...number[]]>
      >();
    });

    test("a predicate that can't take the items is still rejected", () => {
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.batch((group: number[], next: number) => group[0] === next),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.batch(ascending),
      );
      Laned(
        ["a"],
        // @ts-expect-error the source gives strings
        ops.batch({ init: () => ascending }),
      );
    });
  });
});

describe("an operator that takes less than the items", () => {
  // Each of these is an error, as `mixed.map((text: string) => …)` is: an
  // operator for strings would get the numbers and the null too.
  const mixed: (number | string | null)[] = [1, "a", null];
  const unknowns: unknown[] = [1, "a", null];
  function takesString(value: string): void {
    void value;
  }
  function isLong(value: { length: number }): boolean {
    return value.length > 1;
  }
  function isShort(text: string): boolean {
    return text.length < 2;
  }
  function sameLength(group: string[], next: string): boolean {
    return group[0]?.length === next.length;
  }
  const forStrings: ICreateOperator<string> = ops.map((text: string) => text);
  function upperCase(): ICreateOperator<string> {
    return () => ({
      run: async function* () {
        while (true) {
          const text = yield { type: "READ" };
          yield { type: "WRITE", data: text.toUpperCase() };
        }
      },
    });
  }

  describe("as natively", () => {
    test("map with a mapper for strings is refused, and would throw a TypeError", async () => {
      expect(() =>
        // @ts-expect-error the items are numbers and null too
        mixed.map((text: string) => text.toUpperCase()),
      ).toThrow(TypeError);
      await expect(
        Laned(
          mixed,
          // @ts-expect-error the items are numbers and null too
          ops.map((text: string) => text.toUpperCase()),
        ).toArray(),
      ).rejects.toThrow(TypeError);
    });

    test("filter with a predicate for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      void (() => mixed.filter((text: string) => text.length > 0));
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.filter((text: string) => text.length > 0),
      );
    });

    test("filter with a predicate by name for what has a length is refused over unknown items", () => {
      // @ts-expect-error an unknown item may have no length
      void (() => unknowns.filter(isLong));
      // @ts-expect-error an unknown item may have no length
      Laned(unknowns, ops.filter(isLong));
    });

    test("forEach and tap with a function by name for strings are refused", () => {
      // @ts-expect-error the items are numbers and null too
      void (() => mixed.forEach(takesString));
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.tap(takesString));
    });

    test("flatMap with a mapper for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      void (() => mixed.flatMap((text: string) => [text]));
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.flatMap((text: string) => [text]),
      );
    });
  });

  describe("a callback written inline with a type on its parameter", () => {
    test("takeWhile with a predicate for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.takeWhile((text: string) => text.length > 0),
      );
    });

    test("takeUntil with a predicate for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.takeUntil((text: string) => text.length > 0),
      );
    });

    test("dropWhile with a predicate for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.dropWhile((text: string) => text.length > 0),
      );
    });

    test("dropUntil with a predicate for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.dropUntil((text: string) => text.length > 0),
      );
    });

    test("batch with a predicate for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.batch(
          (group: string[], next: string) => group.length < next.length,
        ),
      );
    });

    test("mapPairwise with a mapper for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.mapPairwise((previous: string, next: string) => previous + next),
      );
    });

    test("map after a step that gives strings and null is refused", () => {
      Laned(
        ["a", "bb"],
        ops.map((text) => (text.length > 1 ? text : null)),
        // @ts-expect-error the step before gives null too
        ops.map((text: string) => text.toUpperCase()),
      );
    });

    test("map is refused with the pipeline's options after it too", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.map((text: string) => text.toUpperCase()),
        { concurrent: 2 },
      );
    });
  });

  describe("a callback passed by name", () => {
    test("map with a mapper for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.map(isShort));
    });

    test("filter with a predicate for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.filter(isShort));
    });

    test("takeWhile with a predicate for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.takeWhile(isShort));
    });

    test("batch with a predicate for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.batch(sameLength));
    });
  });

  describe("a definition", () => {
    test("filter with a definition whose predicate is for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        ops.filter({ init: () => (text: string) => text.length > 0 }),
      );
    });

    test("tap with a definition whose callback is a function by name for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, ops.tap({ init: () => takesString }));
    });
  });

  describe("an operator kept in a variable, written by hand or composed", () => {
    test("an ICreateOperator<string> is refused over numbers, strings and null", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, forStrings);
    });

    test("an ICreateOperator<string> is no ICreateOperator<string | number>", () => {
      // @ts-expect-error it would be given numbers too
      const widened: ICreateOperator<string | number> = forStrings;
      void widened;
    });

    test("an operator written by hand for strings is refused", () => {
      // @ts-expect-error the items are numbers and null too
      Laned(mixed, upperCase());
    });

    test("an ILanedOperator<string> is no ILanedOperator<string | number>", () => {
      const generator = upperCase()().run();
      // @ts-expect-error it would be given numbers too
      const widened: ILanedOperator<string | number> = generator;
      void widened;
    });

    test("a compose whose first operator is for strings is refused", () => {
      Laned(
        mixed,
        // @ts-expect-error the items are numbers and null too
        compose(ops.map((text: string) => text.toUpperCase())),
      );
    });

    test("an operator that gives null too is refused inside a compose, before one for strings", () => {
      compose(
        // @ts-expect-error the operator after it takes strings only: in a compose TypeScript reports it here
        ops.map((text: string) => (text.length > 1 ? text : null)),
        ops.map((text: string) => text.toUpperCase()),
      );
    });
  });

  describe("one that takes as much as the items, or more, is accepted as before", () => {
    const strings = ["a", "bb"];
    const toLength: ICreateOperator<unknown, number> = ops.map(
      (item: unknown) => String(item).length,
    );
    function describeItem(item: string | number | null): string {
      return `${typeof item}: ${item}`;
    }
    function count(): ICreateOperator<unknown, number> {
      return () => ({
        maxConcurrent: 1,
        run: async function* () {
          let index = 0;
          while (true) {
            yield { type: "READ" };
            yield { type: "WRITE", data: index++ };
          }
        },
      });
    }

    test("a mapper written inline with no types gets the items' type", () => {
      const result = Laned(
        mixed,
        ops.map((item) => {
          expectTypeOf(item).toEqualTypeOf<number | string | null>();
          return item;
        }),
      );
      expectTypeOf(result).toEqualTypeOf<
        ILanedPipeline<number | string | null>
      >();
    });

    test("a mapper written inline for strings and numbers, over strings", () => {
      const result = Laned(
        strings,
        ops.map((item: string | number) => String(item)),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a mapper by name for numbers, strings and null, over strings", () => {
      const result = Laned(strings, ops.map(describeItem));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a tap written inline for unknown items keeps the strings", () => {
      const result = Laned(
        strings,
        ops.tap((item: unknown) => void item),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("a predicate by name for what has a length keeps the strings", () => {
      const result = Laned(strings, ops.filter(isLong));
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("an ICreateOperator<string> over strings", () => {
      const result = Laned(strings, forStrings);
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<string>>();
    });

    test("an ICreateOperator<unknown, number> over strings", () => {
      const result = Laned(strings, toLength);
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });

    test("an ICreateOperator<unknown, number> is an ICreateOperator<string, number>", () => {
      const narrowed: ICreateOperator<string, number> = toLength;
      expectTypeOf(Laned(strings, narrowed)).toEqualTypeOf<
        ILanedPipeline<number>
      >();
    });

    test("an operator written by hand for unknown items, over strings", () => {
      const result = Laned(strings, count());
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });

    test("an ILanedOperator<unknown, number> is an ILanedOperator<string, number>", () => {
      const narrowed: ILanedOperator<string, number> = count()().run();
      expectTypeOf(narrowed).toEqualTypeOf<ILanedOperator<string, number>>();
    });

    test("a compose whose first operator is for unknown items, over strings", () => {
      const result = Laned(
        strings,
        compose(
          toLength,
          ops.map((length) => length * 2),
        ),
      );
      expectTypeOf(result).toEqualTypeOf<ILanedPipeline<number>>();
    });
  });
});

describe("what doesn't type-check", () => {
  test("an operator that doesn't take what the one before it gives", () => {
    Laned(
      [1],
      ops.map((n) => String(n)),
      // @ts-expect-error the step before gives strings
      ops.map((n: number) => n + 1),
    );
  });

  test("an operator that returns an item instead of yielding it", () => {
    async function* returning(): ILanedOperator<number> {
      const data = yield { type: "READ" };
      // @ts-expect-error returning only finishes it
      return { type: "WRITE", data };
    }
    void returning;
  });

  test("a resolver's result used without awaiting it", () => {
    // @ts-expect-error toArray gives a Promise, even over a sync source
    void Laned([1]).toArray().length;
  });

  test("a pipeline read with for…of", () => {
    // @ts-expect-error a pipeline is an async iterator only
    expect(() => [...Laned([1])]).toThrow(TypeError);
  });
});
