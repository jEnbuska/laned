import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";
import { isNonEmptyArray } from "../utils/array.ts";

/**
 * Groups the items into arrays. `predicate` is asked whether the next item
 * belongs to the group so far: a truthy answer adds it, and a falsy one
 * gives the group on and starts a new one with that item. The last group is
 * given when the source ends. A group is never empty, and its type says so.
 *
 * A `Promise` the predicate returns is awaited. It is asked about one item
 * at a time, whatever the pipeline's `concurrent` is: in the source's order
 * in `"many-per-step"` and `"one-per-step"`, and in the order the items get
 * to it in `"unordered"`.
 *
 * @param predicate Called with the group so far, the next item and that
 *   item's index, which counts from 0. It isn't called for the first item. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `predicate` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned([1, 2, 3], Laned.batch((group) => group.length < 2)).toArray();
 * // => [[1, 2], [3]]
 *
 * // A new group when the day changes:
 * await Laned(
 *   [{ day: 1 }, { day: 1 }, { day: 2 }],
 *   Laned.batch((group, next) => group[0].day === next.day),
 * ).toArray();
 * // => [[{ day: 1 }, { day: 1 }], [{ day: 2 }]]
 * ```
 */
export function batch<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<
        (
          acc: NoInfer<[T, ...T[]]>,
          next: NoInfer<T>,
          index: number,
        ) => boolean | Promise<boolean>
      >, // a signature of its own, and the first; `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T, [T, ...T[]]>;
export function batch<T>(
  predicate: IStatefulCallback<
    (acc: [T, ...T[]], next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T, [T, ...T[]]>;
export function batch<T>(
  predicate: unknown extends T
    ? never
    : (
        acc: NoInfer<[T, ...T[]]>,
        next: NoInfer<T>,
        index: number,
      ) => boolean | Promise<boolean>,
): ICreateOperator<T, [T, ...T[]]>;
export function batch<T>(
  predicate: (
    acc: [T, ...T[]],
    next: T,
    index: number,
  ) => boolean | Promise<boolean>,
): ICreateOperator<T, [T, ...T[]]>;
export function batch<T>(
  predicate: LanedCallback<
    (acc: [T, ...T[]], next: T, index: number) => boolean | Promise<boolean>
  >,
): ICreateOperator<T, [T, ...T[]]> {
  const { init } = toStatefulCallback("batch", "predicate", predicate); // its maxConcurrent changes nothing: batch has one copy anyway
  return function initBatch() {
    const callback = init();
    return {
      maxConcurrent: 1, // it holds the group, which one copy does alone: the predicate is asked about the group, so an item can't get to it before the one ahead of it is in its group
      run: async function* runBatch() {
        let nextIndex = 0; // in the generator: there is one copy of it
        let group: T[] = [];
        try {
          while (true) {
            const next = yield { type: "READ" };
            const index = nextIndex++;
            if (!isNonEmptyArray(group)) {
              group = [next];
              continue;
            }
            if (await callback(group, next, index)) {
              group.push(next);
              continue;
            }
            const data = group;
            group = [next];
            yield { type: "WRITE", data };
          }
        } catch (error) {
          group = []; // or `finally` would give the group before the error
          throw error;
        } finally {
          if (isNonEmptyArray(group)) yield { type: "WRITE", data: group }; // the source ended: it gives what it held
        }
      },
    };
  };
}
