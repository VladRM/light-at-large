/**
 * Compile-time exhaustiveness guard. Put it in the `default` of a switch over a union
 * (`default: return assertNever(item.kind, 'resolveItems')`) so adding a member to the
 * union is a type error until every switch handles it.
 */
export function assertNever(value: never, context = 'switch'): never {
  throw new Error(`[${context}] unhandled case: ${JSON.stringify(value)}`);
}
