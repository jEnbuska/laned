import {
  asStatefulCallback,
  type IStatefulCallback,
  type LanedCallback,
} from "./statefulCallback.ts";
import type { ICreateOperator } from "../protocol.ts";

/**
 * Calls `callback` with each item and gives the item on unchanged: for
 * logging, counting or another side effect.
 *
 * A `Promise` the callback returns is awaited before the item goes on, so
 * its rejection fails the pipeline. What it resolves to is ignored.
 *
 * @param callback Called with each item and its index, which counts from
 *   0. Or a
 *   definition, `{ init, maxConcurrent? }`, whose `init` returns that function
 *   for each `Laned(…)`: see `IStatefulCallback`.
 * @returns An operator for `Laned(source, …operators)`.
 * @throws {TypeError} When `callback` is neither a function nor such a
 *   definition.
 * @example
 * ```ts
 * await Laned(
 *   [1, 2],
 *   Laned.tap((n) => console.log("read", n)),
 *   Laned.map((n) => n * 2),
 * ).toArray();
 * // logs "read 1", then "read 2"
 * // => [2, 4]
 * ```
 */
export function tap<T>(
  callback: IStatefulCallback<(next: T, index: number) => unknown>, // a signature of its own, and the first: statefulCallback.ts says why
): ICreateOperator<T>;
export function tap<T>(
  callback: (next: T, index: number) => unknown,
): ICreateOperator<T>;
export function tap<T>(
  callback: LanedCallback<(next: T, index: number) => unknown>,
): ICreateOperator<T> {
  const { init, maxConcurrent } = asStatefulCallback(
    "tap",
    "callback",
    callback,
  );
  return function initTap() {
    const call = init();
    let index = 0;
    return {
      maxConcurrent,
      run: async function* runTap() {
        while (true) {
          const data = yield { type: "READ" };
          await call(data, index++);
          yield { type: "WRITE", data };
        }
      },
    };
  };
}
