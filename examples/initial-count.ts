export function initialCount(args: unknown): number {
  const value = Number(Array.isArray(args) ? args[0] : undefined);
  return Number.isSafeInteger(value) ? value : 0;
}
