export function hasPath(value: unknown, path: string): boolean {
  if (path === '') return false;

  let current = value;
  for (const key of path.split('.')) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
      return false;
    }
    current = Reflect.get(current, key);
  }
  return true;
}
