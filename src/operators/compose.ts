import type { ILanedCompose } from "../overloads.ts";
import { assertIsOperator, type ICreateOperator } from "../protocol.ts";
import { describe } from "../utils/error.ts";

/** The operators each composed operator is made of. */
export const composedParts = new WeakMap<
  ICreateOperator<any>,
  ICreateOperator<any>[]
>();

/**
 * Makes the operator a pipeline finds `operators` behind. It is nothing by
 * itself: the pipeline it is in runs them in its place.
 */
function toComposed(operators: ICreateOperator<any>[]): ICreateOperator<any> {
  const composed: ICreateOperator<any> = function initCompose() {
    throw new TypeError(
      "A composed operator is run by the pipeline it is in, as the operators it is made of: it can't be created by itself",
    );
  };
  composedParts.set(composed, operators);
  return composed;
}

/**
 * `compose(…operators)` makes one operator of several, to give a part of a
 * pipeline a name and to use it again. From the outside it is an operator
 * like any other, which takes what the first of them takes and gives what
 * the last one gives. It is a name for them, and nothing else: a pipeline
 * runs it as its operators written out, so it has no options. How many items
 * are in work at once, and in which order, is the pipeline's `concurrent`.
 * `compose.of<T>()`, as its first operator, says what it takes.
 */
export const compose: ILanedCompose = Object.assign(
  function compose(...operators: ICreateOperator<any>[]): ICreateOperator<any> {
    const last = operators.at(-1); // an object is the options: an operator is a function
    if (last !== null && typeof last === "object") {
      throw new TypeError(
        `compose: it takes only operators, but its last argument is ${describe(last)}. { concurrent } is an option of the pipeline: Laned(source, …operators, { concurrent })`,
      );
    }
    for (const operator of operators) {
      assertIsOperator("compose(…operators)", operator);
    }
    return toComposed(operators);
  },
  { of: () => toComposed([]) }, // made of no operators: a pipeline writes it out as nothing, so it is there for its type alone
);
