type BuildTuple<Length extends number, T, R extends unknown[] = []> = R['length'] extends Length
  ? R
  : BuildTuple<Length, T, [...R, T]>;

// Inclusive union of integer literals from Min to Max
type NumericRange<
  Min extends number,
  Max extends number,
  Accumulator extends unknown[] = [],
  Out = never,
  Reached extends boolean = false,
> = Accumulator['length'] extends Max
  ? Reached extends true
    ? Out | Accumulator['length']
    : Accumulator['length'] extends Min
      ? Out | Accumulator['length']
      : Out
  : Accumulator['length'] extends Min
    ? NumericRange<Min, Max, [...Accumulator, unknown], Out | Accumulator['length'], true>
    : Reached extends true
      ? NumericRange<Min, Max, [...Accumulator, unknown], Out | Accumulator['length'], true>
      : NumericRange<Min, Max, [...Accumulator, unknown], Out, false>;

export type BuildTuples<Min extends number, Max extends number, T> =
  NumericRange<Min, Max> extends infer L ? (L extends number ? BuildTuple<L, T> : never) : never;
