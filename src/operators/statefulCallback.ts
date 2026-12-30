// What an operator's callback may be, and how an operator reads it.
//
// An operator has a signature for a definition and one for a plain callback,
// the definition's first. One signature with both in a union infers a
// generic function passed by name, as in `map(later)`, as `unknown`. With
// the plain callback's first, a helper written inline, as in
// `map(scan((sum, n) => sum + n, 0))`, gets no types from the source.
import { assertIsCallback } from "./utils.ts";
import { describe } from "../utils/error.ts";

export type IStatefulCallback<Cb extends (...args: any[]) => any> = {
  init: () => Cb; // Cb as it is: through Parameters and ReturnType nothing is inferred
  oneAtATime?: boolean;
};

export type LanedCallback<Cb extends (...args: any[]) => any> =
  | Cb
  | IStatefulCallback<Cb>;

export function getCallbackArgs<Cb extends (...args: any[]) => any>(
  method: string,
  name: string,
  arg: LanedCallback<Cb>,
): { init: () => Cb; maxConcurrent: 1 | undefined } {
  if (typeof arg === "function") {
    return {
      init: () => arg,
      maxConcurrent: undefined,
    };
  }
  if (arg && typeof arg === "object" && "init" in arg) {
    const { init, oneAtATime } = arg;
    assertIsCallback(method, `${name}.init`, init);
    if (oneAtATime !== undefined && typeof oneAtATime !== "boolean") {
      throw new TypeError(
        `${method}(${name}): ${name}.oneAtATime must be a boolean, but got ${describe(oneAtATime)}`,
      );
    }
    return {
      init: () => {
        const callback = init();
        assertIsCallback(method, `${name}.init()`, callback); // here, so no operator checks it again
        return callback;
      },
      maxConcurrent: oneAtATime ? 1 : undefined,
    };
  }
  throw new TypeError(
    `${method}(${name}): ${name} must be a function, but got ${describe(arg)}`,
  );
}
