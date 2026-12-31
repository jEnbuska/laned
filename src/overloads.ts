// The overloads of `Laned(source, …operators, options?)` and of
// `compose(…operators)`, for up to 30 operators.
//
// Every line follows one pattern. Operator `n` writes `T<n>`, and is given
// what operator `n - 1` wrote, `T<n-1>`, as it is: an operator awaits what
// it writes itself, so `map` writes `Awaited` of what its mapper returns.
// The pipeline gives what the last one wrote, awaited: `Awaited<T<n>>`.
// TypeScript infers them left to right,
// which is what lets a callback's argument go without an annotation. A
// variadic signature can't do that: all its operators are inferred at once.
//
// The longest overload comes first. With the options as an optional last
// parameter, a shorter overload first would take the last operator for the
// options, and that operator's callback would lose its types.
import type { ICreateOperator } from "./protocol.ts";
import type {
  ISourceItem,
  ILanedPipeline,
  ILanedOptions,
  ILanedSource,
} from "./types.ts";

type Src = ILanedSource;
type Opt = ILanedOptions;
type T0<S extends Src> = ISourceItem<S>;
type Op<TIn, TOut> = ICreateOperator<TIn, TOut>;

/** The `Laned` function's own type: its signatures, for up to 30 operators. */
// prettier-ignore
export interface ILaned {
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, T29, T30>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>, o29: Op<T28, T29>, o30: Op<T29, T30>, options?: Opt): ILanedPipeline<Awaited<T30>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, T29>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>, o29: Op<T28, T29>, options?: Opt): ILanedPipeline<Awaited<T29>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>, options?: Opt): ILanedPipeline<Awaited<T28>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, options?: Opt): ILanedPipeline<Awaited<T27>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, options?: Opt): ILanedPipeline<Awaited<T26>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, options?: Opt): ILanedPipeline<Awaited<T25>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, options?: Opt): ILanedPipeline<Awaited<T24>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, options?: Opt): ILanedPipeline<Awaited<T23>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, options?: Opt): ILanedPipeline<Awaited<T22>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, options?: Opt): ILanedPipeline<Awaited<T21>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, options?: Opt): ILanedPipeline<Awaited<T20>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, options?: Opt): ILanedPipeline<Awaited<T19>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, options?: Opt): ILanedPipeline<Awaited<T18>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, options?: Opt): ILanedPipeline<Awaited<T17>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, options?: Opt): ILanedPipeline<Awaited<T16>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, options?: Opt): ILanedPipeline<Awaited<T15>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, options?: Opt): ILanedPipeline<Awaited<T14>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, options?: Opt): ILanedPipeline<Awaited<T13>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, options?: Opt): ILanedPipeline<Awaited<T12>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, options?: Opt): ILanedPipeline<Awaited<T11>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, options?: Opt): ILanedPipeline<Awaited<T10>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8, T9>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, options?: Opt): ILanedPipeline<Awaited<T9>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7, T8>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, options?: Opt): ILanedPipeline<Awaited<T8>>;
  <S extends Src, T1, T2, T3, T4, T5, T6, T7>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, options?: Opt): ILanedPipeline<Awaited<T7>>;
  <S extends Src, T1, T2, T3, T4, T5, T6>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, options?: Opt): ILanedPipeline<Awaited<T6>>;
  <S extends Src, T1, T2, T3, T4, T5>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, options?: Opt): ILanedPipeline<Awaited<T5>>;
  <S extends Src, T1, T2, T3, T4>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, options?: Opt): ILanedPipeline<Awaited<T4>>;
  <S extends Src, T1, T2, T3>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, options?: Opt): ILanedPipeline<Awaited<T3>>;
  <S extends Src, T1, T2>(source: S, o1: Op<T0<S>, T1>, o2: Op<T1, T2>, options?: Opt): ILanedPipeline<Awaited<T2>>;
  <S extends Src, T1>(source: S, o1: Op<T0<S>, T1>, options?: Opt): ILanedPipeline<Awaited<T1>>;
  <S extends Src>(source: S, options?: Opt): ILanedPipeline<T0<S>>;
}

// `compose(…operators)`: it takes what its first operator takes
// (`T0`) and gives what its last one gives. The parameters name the items,
// not the operators: a parameter that is a whole operator gives TypeScript
// nothing to infer a callback's argument from, and lets operators that don't
// fit each other through. An editor shows the documentation of the first
// signature for every one of them. `compose.of<T>()` is an operator from `T`
// to `T` in the first parameter's place, so `T0` is read from it before the
// operators after it, and their callbacks get their types from there.
// prettier-ignore
export interface ILanedCompose {
  /**
   * Makes one operator of several, to give a part of a pipeline a name and to
   * use it again.
   *
   * The pipeline runs it as its operators written out, so it takes no options:
   * how many items are in work at once is the pipeline's `concurrent`. It
   * starts from the beginning in every pipeline, so a `take(3)` in it counts
   * anew each time.
   *
   * @param operators Up to 30 operators. No source is there to infer the
   *   first one's items from: start with `compose.of<T>()` to say what they
   *   are, or write the type of the first callback's argument out.
   * @returns An operator that reads what the first one reads and gives what the
   *   last one gives.
   * @throws {TypeError} When an argument isn't an operator. The options go to
   *   `Laned(source, …operators, options)`.
   * @example
   * ```ts
   * const shortWords = compose(
   *   compose.of<string>(),
   *   ops.map((word) => word.trim()),
   *   ops.filter((word) => word.length < 5),
   * );
   *
   * await Laned([" tea ", " coffee "], shortWords).toArray();
   * // => ["tea"]
   * ```
   */
<T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, T29, T30>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>, o29: Op<T28, T29>, o30: Op<T29, T30>): Op<T0, T30>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, T29>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>, o29: Op<T28, T29>): Op<T0, T29>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>, o28: Op<T27, T28>): Op<T0, T28>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>, o27: Op<T26, T27>): Op<T0, T27>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25, T26>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>, o26: Op<T25, T26>): Op<T0, T26>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24, T25>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>, o25: Op<T24, T25>): Op<T0, T25>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23, T24>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>, o24: Op<T23, T24>): Op<T0, T24>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22, T23>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>, o23: Op<T22, T23>): Op<T0, T23>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21, T22>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>, o22: Op<T21, T22>): Op<T0, T22>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20, T21>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>, o21: Op<T20, T21>): Op<T0, T21>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19, T20>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>, o20: Op<T19, T20>): Op<T0, T20>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18, T19>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>, o19: Op<T18, T19>): Op<T0, T19>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17, T18>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>, o18: Op<T17, T18>): Op<T0, T18>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>, o17: Op<T16, T17>): Op<T0, T17>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>, o16: Op<T15, T16>): Op<T0, T16>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>, o15: Op<T14, T15>): Op<T0, T15>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>, o14: Op<T13, T14>): Op<T0, T14>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>, o13: Op<T12, T13>): Op<T0, T13>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>, o12: Op<T11, T12>): Op<T0, T12>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>, o11: Op<T10, T11>): Op<T0, T11>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>, o10: Op<T9, T10>): Op<T0, T10>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8, T9>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>, o9: Op<T8, T9>): Op<T0, T9>;
  <T0, T1, T2, T3, T4, T5, T6, T7, T8>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>, o8: Op<T7, T8>): Op<T0, T8>;
  <T0, T1, T2, T3, T4, T5, T6, T7>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>, o7: Op<T6, T7>): Op<T0, T7>;
  <T0, T1, T2, T3, T4, T5, T6>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>, o6: Op<T5, T6>): Op<T0, T6>;
  <T0, T1, T2, T3, T4, T5>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>, o5: Op<T4, T5>): Op<T0, T5>;
  <T0, T1, T2, T3, T4>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>, o4: Op<T3, T4>): Op<T0, T4>;
  <T0, T1, T2, T3>(o1: Op<T0, T1>, o2: Op<T1, T2>, o3: Op<T2, T3>): Op<T0, T3>;
  <T0, T1, T2>(o1: Op<T0, T1>, o2: Op<T1, T2>): Op<T0, T2>;
  <T0, T1>(o1: Op<T0, T1>): Op<T0, T1>;
  /**
   * Says what a composable takes, as its first operator, so that no callback
   * in it needs a type on its argument.
   *
   * It is typed as an operator that gives its items on, and it isn't run: a
   * pipeline leaves it out, so it costs an item nothing. It is optional, and
   * may stand wherever an operator may, alone too: `compose(compose.of<T>())`
   * gives its items on.
   *
   * @typeParam T The type of the items. Where that is known already, as in a
   *   pipeline or after another operator, it needs none: `compose.of()` takes
   *   it from there. With nothing to take it from, it is `unknown`.
   * @returns An operator from `T` to `T`, which a pipeline leaves out.
   * @example
   * ```ts
   * type User = { name: string; active: boolean };
   *
   * const activeNames = compose(
   *   compose.of<User>(),
   *   ops.filter((user) => user.active),
   *   ops.map((user) => user.name),
   * );
   *
   * await Laned(
   *   [
   *     { name: "Ada", active: true },
   *     { name: "Bob", active: false },
   *   ],
   *   activeNames,
   * ).toArray();
   * // => ["Ada"]
   * ```
   */
  of<T>(): Op<T, T>;
}
