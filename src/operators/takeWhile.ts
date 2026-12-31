import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Gives items until `predicate` returns a falsy value for one, then
 * finishes: that item is not given, nor is anything after it, and the source
 * is closed.
 *
 * To give the item that ends it too, use `takeUntil`, whose predicate says
 * which item is the last: `takeUntil(predicate)` is not
 * `takeWhile(predicate)` and one item more. To drop the first items and give
 * the rest instead, use `dropWhile`.
 *
 * A `Promise` the predicate returns is awaited. It is asked about one item
 * at a time, whatever the pipeline's `concurrent` is: in the source's order
 * in `"many-per-step"` and `"one-per-step"`, and in the order the items get
 * to it in `"unordered"`.
 *
 * @param predicate Called with each item and its index, which counts from
 *   0. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `predicate` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned([1, 1, 1, 2], ops.takeWhile((n) => n === 1)).toArray();
 * // => [1, 1, 1]
 * ```
 */
export function takeWhile<T, R extends T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<(next: NoInfer<T>, index: number) => next is R>, // a signature of its own, and the first; a guard of more than the items fits no R here, so that call goes on to the next signature, which keeps the items' type: statefulCallback.ts says why
): ICreateOperator<T, R>;
export function takeWhile<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<
        (next: NoInfer<T>, index: number) => boolean | Promise<boolean>
      >, // `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T>;
export function takeWhile<T, R extends T>(
  predicate: IStatefulCallback<(next: T, index: number) => next is R>,
): ICreateOperator<T, R>;
export function takeWhile<T>(
  predicate: IStatefulCallback<
    (next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T>;
export function takeWhile<T, R extends T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => next is R,
): ICreateOperator<T, R>;
export function takeWhile<T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function takeWhile<T, R extends T>(
  predicate: (next: T, index: number) => next is R,
): ICreateOperator<T, R>;
export function takeWhile<T>(
  predicate: (next: T, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function takeWhile(
  predicate: LanedCallback<
    (next: any, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<any> {
  const { init } = toStatefulCallback("takeWhile", "predicate", predicate); // its maxConcurrent changes nothing: takeWhile has one copy anyway
  return function initTakeWhile() {
    const callback = init();
    return {
      maxConcurrent: 1, // it stops at the first item to fail, which one copy sees alone: no other copy may get past that item
      run: async function* runTakeWhile() {
        let index = 0; // in the generator: there is one copy of it
        while (true) {
          const data = yield { type: "READ" };
          if (!(await callback(data, index++))) return;
          yield { type: "WRITE", data };
        }
      },
    };
  };
}
