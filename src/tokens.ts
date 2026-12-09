import tokens from "../design/tokens.json";

type Tok = { name: string; value: string };

const all: Tok[] = [
  ...tokens.color.tokens,
  ...tokens.spacing.tokens,
  ...tokens.radius.tokens,
  ...tokens.size.tokens,
  ...tokens.shadow.tokens,
];

const map = new Map(all.map((t) => [t.name, t.value]));

/** Значение токена из design/tokens.json. */
export function tok(name: string): string {
  const v = map.get(name);
  if (v === undefined) throw new Error(`Нет токена ${name}`);
  return v;
}

/** Кладёт все токены в CSS-переменные: --map-land, --ui-bar, --space-4 и т. д. */
export function applyTokens(root: HTMLElement = document.documentElement) {
  for (const t of all) root.style.setProperty(`--${t.name}`, t.value);
  root.style.setProperty("--font-display", tokens.type.families.display);
  root.style.setProperty("--font-sans", tokens.type.families.sans);
}
