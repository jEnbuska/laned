import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Drops items up to and including the first one `predicate` returns a truthy
 * value for, then gives every item after it. The predicate is called for no
 * item after that one. When it is truthy for none, nothing is given.
 *
 * To keep that item, as the first one given, use `dropWhile`, whose
 * predicate says which items to drop: `dropUntil(predicate)` is not
 * `dropWhile(predicate)` and one item more. To give the items up to and
 * including that one and stop instead, use `takeUntil`.
 *
 * A `Promise` the predicate returns is awaited. It is asked about one item
 * at a time, whatever the pipeline's `concurrent` is: in the source's order
 * in `"many-per-step"` and `"one-per-step"`, and in the order the items get
 * to it in `"unordered"`.
 *
 * @param predicate Called with each item and its index, which counts from
 *   0, up to the first item it is truthy for. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `predicate` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned([1, 2, 3, 3, 3], Laned.dropUntil((n) => n === 2)).toArray();
 * // => [3, 3, 3]
 * ```
 */
export function dropUntil<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<
        (next: NoInfer<T>, index: number) => boolean | Promise<boolean>
      >, // `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T>;
export function dropUntil<T>(
  predicate: IStatefulCallback<
    (next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T>;
export function dropUntil<T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function dropUntil<T>(
  predicate: (next: T, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function dropUntil(
  predicate: LanedCallback<
    (next: any, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<any> {
  const { init } = toStatefulCallback("dropUntil", "predicate", predicate); // its maxConcurrent changes nothing: dropUntil has one copy anyway
  return function initDropUntil() {
    const callback = init();
    return {
      maxConcurrent: 1, // it starts after the first item to match, which one copy sees alone: no other copy may give an item before that one
      run: async function* runDropUntil() {
        let index = 0; // in the generator: there is one copy of it
        while (true) {
          const data = yield { type: "READ" };
          if (await callback(data, index++)) break; // that item is dropped too
        }
        while (true) {
          const data = yield { type: "READ" };
          yield { type: "WRITE", data };
        }
      },
    };
  };
}
