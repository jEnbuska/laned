import { describe } from "../utils/error.ts";
import type { ILanedSource } from "../types.ts";
import { isIterableOrIterator } from "../utils/iterable.ts";

/**
 * What can be opened. Anything else throws a `TypeError`, a `Promise` of a
 * source too: the caller awaits it.
 */
export function assertIsSource(
  source: unknown,
): asserts source is ILanedSource {
  if (isIterableOrIterator(source)) return;
  throw new TypeError(
    `Laned(source): source must be an iterable, an async iterable or an iterator, but got ${describe(source)}`,
  );
}
