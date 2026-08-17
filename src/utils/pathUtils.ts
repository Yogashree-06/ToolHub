/** Joins a relative path segment onto a base path using `/` separators. */
export function joinPath(base: string, name: string): string {
  return base ? `${base}/${name}` : name;
}
