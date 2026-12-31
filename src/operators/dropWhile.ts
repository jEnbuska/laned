import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Drops items until `predicate` returns a falsy value for one, then gives
 * that item and every item after it. The predicate is called for no item
 * after that one, so a later item it would be truthy for is given too.
 *
 * To drop that item as well, use `dropUntil`, whose predicate says which
 * item ends the dropping: `dropUntil(predicate)` is not
 * `dropWhile(predicate)` and one item more. To give the first items and
 * stop instead, use `takeWhile`. To drop every item the predicate is truthy
 * for, wherever it is, use `filter`.
 *
 * A `Promise` the predicate returns is awaited. It is asked about one item
 * at a time, whatever the pipeline's `concurrent` is: in the source's order
 * in `"many-per-step"` and `"one-per-step"`, and in the order the items get
 * to it in `"unordered"`.
 *
 * @param predicate Called with each item and its index, which counts from
 *   0, up to the first item it is falsy for. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `predicate` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned([1, 2, 2, 2], Laned.dropWhile((n) => n === 1)).toArray();
 * // => [2, 2, 2]
 * ```
 */
export function dropWhile<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<
        (next: NoInfer<T>, index: number) => boolean | Promise<boolean>
      >, // `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T>;
export function dropWhile<T>(
  predicate: IStatefulCallback<
    (next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T>;
export function dropWhile<T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function dropWhile<T>(
  predicate: (next: T, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function dropWhile(
  predicate: LanedCallback<
    (next: any, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<any> {
  const { init } = toStatefulCallback("dropWhile", "predicate", predicate); // its maxConcurrent changes nothing: dropWhile has one copy anyway
  return function initDropWhile() {
    const callback = init();
    return {
      maxConcurrent: 1, // it starts at the first item to fail, which one copy sees alone: no other copy may give an item before that one
      run: async function* runDropWhile() {
        let index = 0; // in the generator: there is one copy of it
        let data = yield { type: "READ" };
        while (await callback(data, index++)) data = yield { type: "READ" };
        while (true) {
          yield { type: "WRITE", data }; // the first time round, the item that ended the dropping
          data = yield { type: "READ" };
        }
      },
    };
  };
}
