type IsAny<T> = 0 extends 1 & T ? true : false;

type Join<K extends string, P> = P extends string ? `${K}.${P}` : never;

/** Builds dot-separated translation keys and safely handles broad any types. */
export type NestedKeys<T> = IsAny<T> extends true
  ? string
  : T extends object
    ? {
        [K in keyof T & string]: IsAny<T[K]> extends true
          ? K | `${K}.${string}`
          : T[K] extends readonly unknown[]
            ? K
            : T[K] extends object
              ? K | Join<K, NestedKeys<T[K]>>
              : K;
      }[keyof T & string]
    : never;
