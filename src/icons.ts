const urls = import.meta.glob("../design/icons/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** URL иконки из design/icons по имени файла без .svg. */
export function iconUrl(name: string): string {
  const u = urls[`../design/icons/${name}.svg`];
  if (!u) throw new Error(`Нет иконки ${name}`);
  return u;
}
