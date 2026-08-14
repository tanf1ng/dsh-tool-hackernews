/** Clamp a value to an inclusive integer range (value-schema DSL has no numeric bounds). */
export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isInteger(value)) throw new Error(`expected an integer, got ${value}`);
  return Math.min(Math.max(value, min), max);
}
