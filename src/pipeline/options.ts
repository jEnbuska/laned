import { composedParts } from "../operators/compose.ts";
import { map } from "../operators/map.ts";
import {
  type ILanedConcurrent,
  type ILanedOptions,
  type ILanedOrder,
  LANED_ORDERS,
} from "../types.ts";
import { describe } from "../utils/error.ts";
import { assertIsOperator, type ICreateOperator } from "../protocol.ts";
import { isIterator } from "../utils/iterable.ts";

export type SplitLanedOptions = {
  operators: ICreateOperator<any>[];
  concurrent: number;
  order: ILanedOrder;
  signal: AbortSignal;
};
/**
 * Splits what comes after the source into the
 * operators and the options, with what an option is when it isn't given:
 *
 * - `concurrent`: 1, and with it the `order` "one-per-step";
 * - `signal`: one of its own that nothing aborts. A shared one would hold on
 *   to the listener of each pipeline that isn't read to its end.
 *
 * The options are the last argument, when it isn't an operator. A generator
 * isn't either: it's an operator that was started, which can't be started.
 */
export function splitLanedArgs(
  rest: (ICreateOperator<any> | ILanedOptions)[],
): SplitLanedOptions {
  const last = rest.at(-1);
  const [given, options] = isOptions(last)
    ? [rest.slice(0, -1), getOptions(last ?? {})]
    : [rest, getOptions({})]; // everything else is an operator, and so is the last argument when it isn't the options
  const operators = given.flatMap(unpackComposed);
  if (!operators.length) operators.push(map((item: unknown) => item)); // the reader takes its items from the last operator, so there is always one
  return { ...options, operators };
}

function getOptions({
  signal = new AbortController().signal,
  concurrent,
}: ILanedOptions): Omit<SplitLanedOptions, "operators"> {
  assertIsAbortSignal(signal);
  return { signal, ...asCountAndOrder(concurrent) };
}

/**
 * The `signal` option is an `AbortSignal`. Anything else but `undefined`
 * throws a `TypeError` when `Laned` is called.
 */
function assertIsAbortSignal(signal: unknown): asserts signal is AbortSignal {
  if (signal instanceof AbortSignal) return;
  throw new TypeError(
    `Laned(source, { signal }): signal must be an AbortSignal or undefined, but got ${describe(signal)}`,
  );
}

/**
 * The last argument is the options when it is an object: an operator is a
 * function. A generator isn't the options: it's an operator that was started.
 */
function isOptions(arg: unknown): arg is ILanedOptions | undefined | null {
  if (arg == null) return true;
  return typeof arg === "object" && !isIterator(arg);
}

/**
 * Reads the `concurrent` option into a concurrent and an order:
 *
 * - without it, or with a concurrent of 1, one item at a time, which is
 *   "one-per-step": each operator has one item. Another order with a
 *   concurrent of 1 is one item at a time too: nothing can overtake;
 * - a higher concurrent alone has the order "many-per-step".
 */
function asCountAndOrder(
  arg: ILanedConcurrent = 1,
): Pick<SplitLanedOptions, "concurrent" | "order"> {
  const pair: readonly unknown[] = Array.isArray(arg) ? arg : [arg];
  const [given, order] = pair as [number, ILanedOrder?];
  if (order !== undefined && !LANED_ORDERS.includes(order)) {
    const names = LANED_ORDERS.map((name) => `"${name}"`);
    throw new RangeError(
      `{ concurrent: [count, order] }: order must be one of ${names.join(", ")}, but got ${describe(order)}`,
    );
  }
  const concurrent = asConcurrentCount(given, "{ concurrent }: the count");
  if (concurrent > 1) return { concurrent, order: order ?? "many-per-step" };
  return { concurrent, order: "one-per-step" }; // whatever order was given: with one item at a time every order gives the same
}

const MAX_CONCURRENT = 50;

/**
 * Throws unless `count` is a count of things that run at once, the
 * `concurrent` option or a `maxConcurrent`: an integer from 1 to 50.
 * Anything else, a fraction or a string included, is a `RangeError` that
 * starts with `name`.
 */
export function assertIsConcurrentCount(
  count: unknown,
  name: string,
): asserts count is number {
  const isValid =
    typeof count === "number" &&
    Number.isInteger(count) &&
    count >= 1 &&
    count <= MAX_CONCURRENT;
  if (isValid) return;
  throw new RangeError(
    `${name} must be an integer from 1 to ${MAX_CONCURRENT}, but got ${describe(count)}`,
  );
}

/** Gives `count` back once `assertIsConcurrentCount` has let it through. */
export function asConcurrentCount(count: number, name: string): number {
  assertIsConcurrentCount(count, name);
  return count;
}

function unpackComposed(
  operator: ICreateOperator<any> | ILanedOptions,
): ICreateOperator<any>[] {
  assertIsOperator("Laned(source, …operators, options?)", operator);
  const packed = composedParts.get(operator);
  if (packed) return packed.flatMap(unpackComposed);
  return [operator];
}
