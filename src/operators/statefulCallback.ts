// What an operator's callback may be, and how an operator reads it.
//
// An operator has a signature for a definition and one for a plain callback,
// the definition's first. One signature with both in a union infers a
// generic function passed by name, as in `map(later)`, as `unknown`. With
// the plain callback's first, a helper written inline, as in
// `map(scan((sum, n) => sum + n, 0))`, gets no types from the source.
//
// An operator that gives its items on as they are (`tap`, `filter`,
// `takeWhile`, `takeUntil`, `dropWhile`, `dropUntil` and `batch`) has each
// of the two twice: first with the
// callback's parameters in `NoInfer`, then without. A function passed by
// name has its parameter's type already, and without `NoInfer` that type
// becomes the items': `tap(console.log)` made them `any`, and
// `filter(Boolean)` `unknown`. With it the items' type comes from the
// pipeline alone. Where nothing gives one, as for an operator kept in a
// variable, that signature's callback is a `never`, which no callback fits
// (`unknown extends T ? never : …`, written out in each: there is no type
// for it), so the one after it reads the type from the callback, as before.
// Without that, `filter(isTruthy)` kept in a variable, with a generic
// `isTruthy`, is an operator for `unknown` and no longer one for any items.
// A type guard's signature has such a twin too (`filter`, `takeWhile`), and
// it is the first of the four: the guard's with `NoInfer`, the plain one
// with `NoInfer`, the guard's, the plain one. A guard of more than the items,
// as `isStringOrNumber` over strings, fits no `TOut extends T` in the first
// and goes on to the second, which keeps the items' type, as the native
// `filter` does. Without the twin the guard's own signature read both types
// from the guard, and the items became `string | number`. An assertion's in
// `tap` has its twin before it too: any function fits `asserts next is R`,
// so no function gets past it.
import { assertIsCallback } from "./utils.ts";
import { assertIsConcurrentCount } from "../protocol.ts";

/**
 * A callback with state, for an operator that takes a callback: `map`,
 * `filter`, `tap`, `flatMap`, `mapPairwise`, `takeWhile`, `takeUntil`,
 * `dropWhile`, `dropUntil` and `batch` take one in place of the function.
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
 * const runningTotal = ops.map(scan((sum: number, n: number) => sum + n, 0));
 * await Laned([1, 2, 3], runningTotal).toArray();
 * // => [1, 3, 6]
 * await Laned([1, 2, 3], runningTotal).toArray();
 * // => [1, 3, 6]
 *
 * // No state, only a limit: four users are loaded at a time, and two saved.
 * await Laned(
 *   ids,
 *   ops.map(loadUser),
 *   ops.map({ init: () => saveUser, maxConcurrent: 2 }),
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

/**
 * Reads an operator's callback, a function or a definition, as a definition.
 * A function is one whose `init` returns it. Called in the operator's outer
 * function, so what is wrong throws where it is written: a `TypeError`
 * unless it is a function or has an `init` function, and a `RangeError` for
 * a `maxConcurrent` that is no integer from 1 to 50.
 */
export function toStatefulCallback<Cb extends (...args: any[]) => any>(
  method: string,
  name: string,
  callback: LanedCallback<Cb>,
): IStatefulCallback<Cb> {
  const isDefinition =
    typeof callback === "object" && callback !== null && "init" in callback;
  if (!isDefinition) {
    assertIsCallback(method, name, callback); // anything else than the two is refused as before there were definitions
    return { init: () => callback };
  }
  const { init, maxConcurrent } = callback;
  assertIsCallback(method, `${name}.init`, init);
  if (maxConcurrent !== undefined) {
    assertIsConcurrentCount(
      maxConcurrent,
      `${method}(${name}): ${name}.maxConcurrent`,
    ); // here and not only in the pipeline, so takeWhile and batch, and the others that have one copy anyway and don't use it, refuse a wrong one too
  }
  return {
    maxConcurrent,
    init() {
      const made = init.call(callback); // as its method, so an `init() {…}` can read its own object with `this`
      assertIsCallback(method, `${name}.init()`, made); // here, so no operator checks it
      return made;
    },
  };
}
