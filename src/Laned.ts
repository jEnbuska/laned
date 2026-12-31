import { compose } from "./operators/compose.ts";
import type { ILanedCompose, ILanedSignatures } from "./overloads.ts";
import { createPipeline } from "./pipeline/createPipeline.ts";

/** The `Laned` function, with `compose` as its property. */
export type ILaned = ILanedSignatures & { compose: ILanedCompose };

/**
 * `Laned(source, …operators, options?)` runs `source` through the operators
 * and returns the pipeline, whose resolvers (`toArray()`, `reduce()`,
 * `find()`, …) read it and give a `Promise` of the result.
 *
 * - It is lazy: nothing is read before a resolver, `for await` or the
 *   pipeline's own `next()` asks for it, and only what the result needs is
 *   read. The source is closed when the pipeline ends early or fails.
 * - A `Promise` an operator's callback returns is awaited before the next
 *   operator gets it: one item at a time and in order, unless the options
 *   say `concurrent`.
 * - The operators are functions of `ops`, the export beside `Laned`:
 *   `ops.map`, `filter`, `tap`, `take`, `takeWhile`, `drop`, `dropLast`,
 *   `flat`, `flatMap`, `mapPairwise` and `batch`.
 *
 * @param source An iterable, an iterator or an async iterable. A `Promise`
 *   of one is not a source: `await` it first.
 * @param operators Up to 30 operators, each made by a function of `ops`.
 *   An item goes through them in the order they are written.
 * @param options Always last: `{ concurrent, signal }`.
 * @returns The pipeline: an async iterator with the resolvers as its methods.
 * @throws {TypeError} When the source can't be iterated, an operator isn't a
 *   function or `signal` isn't an `AbortSignal`.
 * @throws {RangeError} When `concurrent` isn't an integer from 1 to 50, or
 *   its order isn't one of the three.
 * @example
 * ```ts
 * await Laned(
 *   [1, 2, 3, 4],
 *   ops.filter((n) => n % 2 === 0),
 *   ops.map((n) => n * 10),
 * ).toArray();
 * // => [20, 40]
 *
 * // Async callbacks, two at a time, stopped by a signal:
 * await Laned(ids, ops.map((id) => loadUser(id)), {
 *   concurrent: 2,
 *   signal: controller.signal,
 * }).toArray();
 *
 * // It is an async iterator too:
 * for await (const user of Laned(ids, ops.map(loadUser))) {
 *   console.log(user);
 * }
 * ```
 */
export const Laned: ILaned = Object.assign(createPipeline as ILanedSignatures, {
  compose: compose as ILanedCompose,
});
