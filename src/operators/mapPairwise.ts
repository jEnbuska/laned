import {
  asStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Gives what `mapper` returns for each item and the one before it. A source
 * of n items gives n - 1, and one of fewer than two gives nothing. A
 * `Promise` the mapper returns is awaited.
 *
 * @param mapper Called with the item before and the item itself. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `mapper` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned(
 *   [1, 2, 4],
 *   Laned.mapPairwise((previous, next) => next - previous),
 * ).toArray();
 * // => [1, 2]
 * ```
 */
export function mapPairwise<T, TOut>(
  mapper: IStatefulCallback<(previous: T, next: T) => TOut>, // a signature of its own, and the first: statefulCallback.ts says why
): ICreateOperator<T, Awaited<TOut>>;
export function mapPairwise<T, TOut>(
  mapper: (previous: T, next: T) => TOut,
): ICreateOperator<T, Awaited<TOut>>;
export function mapPairwise<T, TOut>(
  mapper: LanedCallback<(previous: T, next: T) => TOut>,
): ICreateOperator<T, Awaited<TOut>> {
  const { init, maxConcurrent } = asStatefulCallback(
    "mapPairwise",
    "mapper",
    mapper,
  );
  return function initMapPairwise() {
    const callback = init();
    /** In an object, because an item can be `undefined`. */
    let previous: { data: T } | undefined;
    return {
      maxConcurrent,
      run: async function* runMapPairwise() {
        while (true) {
          const next = yield { type: "READ" };
          const before = previous;
          previous = { data: next };
          if (!before) continue;
          yield { type: "WRITE", data: await callback(before.data, next) };
        }
      },
    };
  };
}
