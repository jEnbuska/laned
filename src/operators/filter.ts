import {
  toStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Gives the items `predicate` returns a truthy value for, and drops the
 * rest.
 *
 * A `Promise` the predicate returns is awaited, and what it resolves to is
 * the answer. A type guard narrows the type of the items that go on.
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
 * await Laned([1, 2, 3, 4], ops.filter((n) => n % 2 === 0)).toArray();
 * // => [2, 4]
 *
 * // A type guard: the result is a `string[]`.
 * await Laned(
 *   [1, "a", 2, "b"],
 *   ops.filter((item): item is string => typeof item === "string"),
 * ).toArray();
 * // => ["a", "b"]
 * ```
 */
export function filter<T, TOut extends T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<(next: NoInfer<T>, index: number) => next is TOut>, // a signature of its own, and the first; a guard of more than the items fits no TOut here, so that call goes on to the next signature, which keeps the items' type: statefulCallback.ts says why
): ICreateOperator<T, TOut>;
export function filter<T>(
  predicate: unknown extends T
    ? never
    : IStatefulCallback<(next: NoInfer<T>, index: number) => unknown>, // `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T>;
export function filter<T, TOut extends T>(
  predicate: IStatefulCallback<(next: T, index: number) => next is TOut>,
): ICreateOperator<T, TOut>;
export function filter<T>(
  predicate: IStatefulCallback<(next: T, index: number) => unknown>,
): ICreateOperator<T>;
export function filter<T, TOut extends T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => next is TOut,
): ICreateOperator<T, TOut>;
export function filter<T>(
  predicate: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => unknown,
): ICreateOperator<T>;
export function filter<T, TOut extends T>(
  predicate: (next: T, index: number) => next is TOut,
): ICreateOperator<T, TOut>;
export function filter<T>(
  predicate: (next: T, index: number) => unknown,
): ICreateOperator<T>;
export function filter<T>(
  predicate: LanedCallback<(next: T, index: number) => unknown>,
): ICreateOperator<T> {
  const { init, maxConcurrent } = toStatefulCallback(
    "filter",
    "predicate",
    predicate,
  );
  return function initFilter() {
    const callback = init();
    let index = 0;
    return {
      maxConcurrent,
      run: async function* runFilter() {
        while (true) {
          const data = yield { type: "READ" };
          if (await callback(data, index++)) {
            yield { type: "WRITE", data };
          }
        }
      },
    };
  };
}
