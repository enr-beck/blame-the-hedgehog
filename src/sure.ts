/* For values that have to be there at this point. If one is missing after all, the mistake shows up here and
   not somewhere later. */
export function sure<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('A value is missing');
  return value;
}
