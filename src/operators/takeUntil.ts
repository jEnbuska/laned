import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Gives items up to and including the first one `predicate` returns a truthy
 * value for, then finishes: that item is the last one given, and the source
 * is closed without another item being read.
 *
 * To stop before that item, without giving it, use `takeWhile`, whose
 * predicate says which items to keep: `takeUntil(predicate)` is not
 * `takeWhile(predicate)` and one item more. To drop up to and including
 * that item and give the rest, use `dropUntil`.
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
 * await Laned([1, 1, 1, 2], Laned.takeUntil((n) => n === 2)).toArray();
 * // => [1, 1, 1, 2]
 * ```
 */
export function takeUntil<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<
        (next: NoInfer<T>, index: number) => boolean | Promise<boolean>
      >, // `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T>;
export function takeUntil<T>(
  predicate: IStatefulCallback<
    (next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T>;
export function takeUntil<T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function takeUntil<T>(
  predicate: (next: T, index: number) => boolean | Promise<boolean>,
): ICreateOperator<T>;
export function takeUntil(
  predicate: LanedCallback<
    (next: any, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<any> {
  const { init } = toStatefulCallback("takeUntil", "predicate", predicate); // its maxConcurrent changes nothing: takeUntil has one copy anyway
  return function initTakeUntil() {
    const callback = init();
    return {
      maxConcurrent: 1, // it stops at the first item to match, which one copy sees alone: no other copy may get past that item
      run: async function* runTakeUntil() {
        let index = 0; // in the generator: there is one copy of it
        while (true) {
          const data = yield { type: "READ" };
          const isLast = await callback(data, index++);
          yield { type: "WRITE", data };
          if (isLast) return; // after the write and before the next READ, so nothing past that item is read
        }
      },
    };
  };
}
