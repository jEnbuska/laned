// What an operator's callback may be, and how an operator reads it.
//
// An operator has a signature for a definition and one for a plain callback,
// the definition's first. One signature with both in a union infers a
// generic function passed by name, as in `map(later)`, as `unknown`. With
// the plain callback's first, a helper written inline, as in
// `map(scan((sum, n) => sum + n, 0))`, gets no types from the source.
import { assertIsCallback } from "./utils.ts";
import { asConcurrentCount } from "../pipeline/options.ts";
import { describe } from "../utils/error.ts";

/**
 * A callback with state, for an operator that takes a callback: `map`,
 * `filter`, `tap`, `flatMap`, `mapPairwise`, `takeWhile` and `batch` take
 * one in place of the function.
 *
 * - `init`: returns the callback. Each `Laned(…)` calls it once, when it is
 *   called, so what the callback remembers starts from the beginning in
 *   every pipeline, also when its operator is kept in a variable. What it
 *   throws is thrown by `Laned(…)`.
 * - `maxConcurrent`: the most calls of the callback that run at once,
 *   whatever the pipeline's `concurrent` is: an integer from 1 to 50, as an
 *   operator's own. Without it, as many as the pipeline has. The calls that
 *   run at once share what `init` declared: change that in one go, never
 *   across an `await`, or say `maxConcurrent: 1`.
 *
 * @example
 * ```ts
 * // A mapper that gives what `reducer` has made of the items so far.
 * function scan<T, TAcc>(
 *   reducer: (acc: TAcc, item: T) => TAcc,
 *   initial: TAcc,
 * ): IStatefulCallback<(item: T) => TAcc> {
 *   return {
 *     maxConcurrent: 1, // each answer needs the one before it
 *     init: () => {
 *       let acc = initial; // once for each `Laned(…)`
 *       return (item) => (acc = reducer(acc, item));
 *     },
 *   };
 * }
 *
 * const runningTotal = Laned.map(scan((sum: number, n: number) => sum + n, 0));
 * await Laned([1, 2, 3], runningTotal).toArray();
 * // => [1, 3, 6]
 * await Laned([1, 2, 3], runningTotal).toArray();
 * // => [1, 3, 6]
 *
 * // No state, only a limit: four users are loaded at a time, and two saved.
 * await Laned(
 *   ids,
 *   Laned.map(loadUser),
 *   Laned.map({ init: () => saveUser, maxConcurrent: 2 }),
 *   { concurrent: 4 },
 * ).toArray();
 * ```
 */
export type IStatefulCallback<Cb extends (...args: any[]) => any> = {
  init: () => Cb; // Cb as it is: through Parameters and ReturnType nothing is inferred
  maxConcurrent?: number;
};

export type LanedCallback<Cb extends (...args: any[]) => any> =
  | Cb
  | IStatefulCallback<Cb>;

export function getCallbackArgs<Cb extends (...args: any[]) => any>(
  method: string,
  name: string,
  arg: LanedCallback<Cb>,
): IStatefulCallback<Cb> {
  if (typeof arg === "function") {
    return {
      init: () => arg,
      maxConcurrent: undefined,
    };
  }
  if (arg && typeof arg === "object" && "init" in arg) {
    const { init, maxConcurrent } = arg;
    assertIsCallback(method, `${name}.init`, init);
    if (maxConcurrent !== undefined) {
      asConcurrentCount(
        maxConcurrent,
        `${method}(${name}): ${name}.maxConcurrent`, // here, so it throws where it is written, and for takeWhile and batch too, which don't use it
      );
    }
    return {
      init: () => {
        const callback = init();
        assertIsCallback(method, `${name}.init()`, callback); // here, so no operator checks it again
        return callback;
      },
      maxConcurrent,
    };
  }
  throw new TypeError(
    `${method}(${name}): ${name} must be a function, but got ${describe(arg)}`,
  );
}
