import type { ILanedCompose } from "../overloads.ts";
import { assertIsOperator, type ICreateOperator } from "../protocol.ts";
import { describe } from "../utils/error.ts";

/** The operators each composed operator is made of. */
export const composedParts = new WeakMap<
  ICreateOperator<any>,
  ICreateOperator<any>[]
>();

/**
 * What every `compose.of<T>()` returns. It is there for its type, which
 * says what a composable takes, and to show where a `compose(…)` starts. A
 * pipeline that is given it as an operator calls it as one, so it throws
 * where that pipeline is written.
 */
function composeOf(): never {
  throw new TypeError(
    "compose.of<T>() says what a composable takes, as the first argument of compose(compose.of<T>(), …operators): it is not an operator",
  );
}

/**
 * `compose(compose.of<T>(), …operators)` makes one operator of several, to
 * give a part of a pipeline a name and to use it again. `compose.of<T>()`
 * says what it takes. From the outside it is an operator like any other,
 * which takes `T` and gives what the last of its operators gives. It is a
 * name for them, and nothing else: a pipeline runs it as its operators
 * written out, so it has no options. How many items are in work at once,
 * and in which order, is the pipeline's `concurrent`.
 */
export const compose: ILanedCompose = Object.assign(
  function compose(
    of: unknown,
    ...operators: ICreateOperator<any>[]
  ): ICreateOperator<any> {
    if (of !== composeOf) {
      throw new TypeError(
        `compose: its first argument must be compose.of<T>(), which says what the composable takes, but got ${describe(of)}: compose(compose.of<T>(), …operators)`,
      );
    }
    const last = operators.at(-1); // an object is the options: an operator is a function
    if (last !== null && typeof last === "object") {
      throw new TypeError(
        `compose: it takes only operators, but its last argument is ${describe(last)}. { concurrent } is an option of the pipeline: Laned(source, …operators, { concurrent })`,
      );
    }
    for (const operator of operators) {
      assertIsOperator("compose(compose.of<T>(), …operators)", operator);
    }
    const composed: ICreateOperator<any> = function initCompose() {
      throw new TypeError(
        "A composed operator is run by the pipeline it is in, as the operators it is made of: it can't be created by itself",
      );
    };
    composedParts.set(composed, operators); // without `of`: a composed operator costs what its operators cost
    return composed;
  },
  { of: () => composeOf as never }, // every call returns the same function: only its type differs
);
