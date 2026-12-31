import {
  toStatefulCallback,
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
 * An assertion function, `(item) => asserts item is R`, narrows the type of
 * the items that go on, as a type guard does in `filter`: what it throws
 * fails the pipeline. An `async` callback can't be one, and an
 * `asserts item` with no type narrows nothing.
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
 *
 * // An assertion function: `text` is a `string`, and the result a `string[]`.
 * function assertIsString(value: unknown): asserts value is string {
 *   if (typeof value !== "string") {
 *     throw new TypeError(`not a string: ${value}`);
 *   }
 * }
 * const values: (string | number)[] = ["a", "b"];
 * await Laned(
 *   values,
 *   Laned.tap(assertIsString),
 *   Laned.map((text) => text.toUpperCase()),
 * ).toArray();
 * // => ["A", "B"]
 *
 * await Laned([1, "a"], Laned.tap(assertIsString)).toArray();
 * // rejects with TypeError: not a string: 1
 * ```
 */
export function tap<T, R extends T>(
  callback: unknown extends T
    ? never
    : IStatefulCallback<(next: NoInfer<T>, index: number) => asserts next is R>, // a signature of its own, and the first; `never` where no pipeline gives T, so that call goes on to the same signature without NoInfer: statefulCallback.ts says why
): ICreateOperator<T, R>;
export function tap<T, R extends T>(
  callback: IStatefulCallback<(next: T, index: number) => asserts next is R>,
): ICreateOperator<T, R>;
export function tap<T>(
  callback: IStatefulCallback<(next: T, index: number) => unknown>,
): ICreateOperator<T>;
export function tap<T, R extends T>(
  callback: unknown extends T
    ? never
    : (next: NoInfer<T>, index: number) => asserts next is R,
): ICreateOperator<T, R>;
export function tap<T, R extends T>(
  callback: (next: T, index: number) => asserts next is R,
): ICreateOperator<T, R>;
export function tap<T>(
  callback: (next: T, index: number) => unknown,
): ICreateOperator<T>;
export function tap<T>(
  callback: LanedCallback<(next: T, index: number) => unknown>,
): ICreateOperator<T> {
  const { init, maxConcurrent } = toStatefulCallback(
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
