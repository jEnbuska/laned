// What an operator says to the runner, and what it gets back for it.
import { describe } from "./utils/error.ts";

export type ILanedRead = { type: "READ"; data?: undefined };
export type ILanedWrite<TOut = unknown> = { type: "WRITE"; data: TOut };
/**
 * What an operator yields to the runner:
 *
 * - `READ`: read the next item for me. I get it back.
 * - `WRITE`: give `data` to the next operator, as it is. I'm resumed once it
 *   is taken, and with one item at a time only when the next one is asked
 *   for.
 */
export type ILanedResult<TOut> = ILanedRead | ILanedWrite<TOut>;

/**
 * One step of a pipeline, running: an async generator that yields what it
 * needs next. It reads `TIn` and writes `TOut`. What it needs awaited it
 * awaits itself, an answer of its callback and an item it writes alike:
 * the pipeline gives the next operator what was written, as it is.
 * Everything it gives, it yields. It is finished when it returns, which
 * gives nothing, and only then: a bare `yield` is an error.
 *
 * When the source ends, the generator is returned at its `READ`, so a
 * `finally` block is where it yields what it still holds. When the pipeline
 * fails or is left early it is returned too, and nobody takes what it yields
 * then: no operator is thrown at.
 *
 * `next` is in the type twice: as `AsyncGenerator`'s method, and as a
 * property. TypeScript checks a method's parameter both ways and a
 * property's one way. So only with the property is an operator that reads
 * strings refused where the items are numbers too, as an array's `map`
 * refuses a callback for strings there. One that reads more than it is
 * given is accepted.
 */
export type ILanedOperator<TIn, TOut = TIn> = AsyncGenerator<
  ILanedResult<TOut>,
  void,
  TIn
> & {
  next: (
    ...[value]: [] | [TIn]
  ) => Promise<IteratorResult<ILanedResult<TOut>, void>>;
};

/** Starts one copy of an operator. */
type IRunOperator<TIn, TOut = TIn> = () => ILanedOperator<TIn, TOut>;

/**
 * What `Laned(…)` takes as an operator, and `ops.map(mapper)` returns:
 * the function that starts it. `TIn` is what the operator before it writes,
 * and `TOut` what it writes itself. `map` awaits what its mapper returns, so
 * it writes `Awaited` of that.
 *
 * Each `Laned(…)` calls it once, so what an operator remembers starts from
 * the beginning every time. It returns:
 *
 * - `run`: starts a copy of the operator, one for each item the operator has
 *   at once. The copies share what is declared outside the generator.
 * - `maxConcurrent`: the most copies of it that may run at once, whatever the
 *   pipeline's `concurrent` is. `take` says 1: it counts its items, which
 *   one copy does alone. Without it, as many as the pipeline has. In
 *   "one-per-step" every operator has one copy. It is an integer from 1 to
 *   50: anything else is a `RangeError` when `Laned` is called, in every
 *   order.
 *
 * @example
 * ```ts
 * // Gives every `step`th item.
 * function every<T>(step: number): ICreateOperator<T> {
 *   return () => {
 *     let index = 0; // once for each `Laned(…)`
 *     return {
 *       run: async function* () {
 *         while (true) {
 *           const data = yield { type: "READ" };
 *           if (index++ % step === 0) yield { type: "WRITE", data };
 *         }
 *       },
 *     };
 *   };
 * }
 *
 * await Laned(["a", "b", "c"], every(2)).toArray();
 * // => ["a", "c"]
 * ```
 */
export type ICreateOperator<TIn = unknown, TOut = TIn> = () => {
  run: IRunOperator<TIn, TOut>;
  maxConcurrent?: number;
};

/** An operator is a function, which the pipeline's options aren't. */
function isOperator(value: unknown): value is ICreateOperator<any> {
  return typeof value === "function";
}

export function assertIsOperator(
  method: string,
  value: unknown,
): asserts value is ICreateOperator<any> {
  if (isOperator(value)) return;
  throw new TypeError(
    `${method}: an operator must be a function, as ops.map(…) returns, but got ${describe(value)}`,
  );
}

const MAX_CONCURRENT = 50;

/**
 * Throws unless `count` is a count of things that run at once: an integer
 * from 1 to 50. It is the range of an operator's `maxConcurrent`, and of
 * what is limited by it: a callback's own `maxConcurrent` and the
 * pipeline's `concurrent`. Anything else, a fraction or a string included,
 * is a `RangeError` that starts with `name`.
 */
export function assertIsConcurrentCount(
  count: unknown,
  name: string,
): asserts count is number {
  const isValid =
    typeof count === "number" &&
    Number.isInteger(count) &&
    count >= 1 &&
    count <= MAX_CONCURRENT;
  if (isValid) return;
  throw new RangeError(
    `${name} must be an integer from 1 to ${MAX_CONCURRENT}, but got ${describe(count)}`,
  );
}

/** Gives `count` back once `assertIsConcurrentCount` has let it through. */
export function asConcurrentCount(count: number, name: string): number {
  assertIsConcurrentCount(count, name);
  return count;
}

/**
 * What to say of a message that isn't one of the protocol's, or of a bare
 * `yield`. The text only: the error is made where it is thrown, so its
 * stack starts there.
 */
export function unexpectedMessage(message: unknown): string {
  const got = message
    ? `${describe((message as { type?: unknown }).type)} as its type`
    : describe(message);
  return `An operator must yield a READ or WRITE message, but got ${got}`;
}
