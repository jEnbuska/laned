// What a generator of a pipeline said last: it is done, it wants an item
// (READ) or it holds one (WRITE).
import {
  unexpectedMessage,
  type ILanedResult,
  type ILanedRead,
  type ILanedWrite,
} from "../protocol.ts";

export function isWriteResult(
  result: IteratorResult<ILanedResult<unknown>, void> | undefined,
): result is { value: ILanedWrite } {
  if (!result || result.done) return false;
  return result.value?.type === "WRITE";
}

export function asWriteResult(
  result: IteratorResult<ILanedResult<unknown>, void> | undefined,
): { value: ILanedWrite } {
  if (isWriteResult(result)) return result;
  const got = result && (result.done ? "Done" : result.value.type);
  throw new Error(
    `Expected result to be type: "WRITE" but was ${got} result instead`,
  );
}

export function isReadResult(
  result: IteratorResult<ILanedResult<unknown>, void> | undefined,
): result is { value: ILanedRead } {
  if (!result || result.done) return false;
  return result.value?.type === "READ";
}

export function asLanedResult(
  result: IteratorResult<unknown>,
): IteratorResult<ILanedResult<unknown>> {
  if (isLanedResult(result)) return result;
  throw new TypeError(unexpectedMessage(result.value));
}

function isLanedResult(
  result: IteratorResult<any>,
): result is IteratorResult<ILanedResult<unknown>> {
  if (result.done) return true;
  if (!result.value) return false;
  switch (result.value.type) {
    case "READ":
      return true;
    case "WRITE":
      return "data" in result.value;
    default:
      return false;
  }
}
