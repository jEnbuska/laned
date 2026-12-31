import {
  asStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Gives what `mapper` returns for each item.
 *
 * A `Promise` the mapper returns is awaited, and the next operator gets what
 * it resolves to: one at a time and in order, unless the pipeline has a
 * `concurrent`. If it rejects, or the mapper throws, the pipeline rejects
 * with that error.
 *
 * @param mapper Called with each item and its index, which counts from 0. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `mapper` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned([1, 2, 3], Laned.map((n) => n * 2)).toArray();
 * // => [2, 4, 6]
 *
 * // An async mapper is awaited, here three at a time:
 * await Laned(ids, Laned.map((id) => loadUser(id)), {
 *   concurrent: 3,
 * }).toArray();
 * ```
 */
export function map<TIn, TOut>(
  mapper: IStatefulCallback<(next: TIn, index: number) => TOut>, // a signature of its own, and the first: statefulCallback.ts says why
): ICreateOperator<TIn, Awaited<TOut>>;
export function map<TIn, TOut>(
  mapper: (next: TIn, index: number) => TOut,
): ICreateOperator<TIn, Awaited<TOut>>;
export function map<TIn, TOut>(
  mapper: LanedCallback<(next: TIn, index: number) => TOut>,
): ICreateOperator<TIn, Awaited<TOut>> {
  const { init, maxConcurrent } = asStatefulCallback("map", "mapper", mapper);
  return function initMap() {
    const callback = init();
    let index = 0;
    return {
      maxConcurrent,
      run: async function* runMap() {
        while (true) {
          const next = yield { type: "READ" };
          yield { type: "WRITE", data: await callback(next, index++) };
        }
      },
    };
  };
}
