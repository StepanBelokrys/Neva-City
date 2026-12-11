import { SKILLS, SKILL_LABELS, type BuiltinSkill, type CustomSkill, type Glyph, type Skill } from "./types";

/**
 * Реестр навыков: шесть встроенных и свои. Свои кладёт App при загрузке
 * (`setCustomSkills`), остальной код спрашивает подписи и значки отсюда.
 */

type Sphere = CustomSkill["sphere"];

const BUILTIN_SPHERE: Record<BuiltinSkill, Sphere> = {
  career: "work",
  home: "home",
  cook: "home",
  social: "love",
  health: "health",
  money: "money",
};

let custom: CustomSkill[] = [];

export function setCustomSkills(list: CustomSkill[]) {
  custom = list;
}

const isBuiltin = (id: string): id is BuiltinSkill => (SKILLS as readonly string[]).includes(id);

export interface SkillInfo {
  id: Skill;
  name: string;
  glyph: Glyph;
  sphere: Sphere;
  builtin: boolean;
}

export function skillInfo(id: Skill): SkillInfo {
  if (isBuiltin(id)) return { id, name: SKILL_LABELS[id], glyph: id, sphere: BUILTIN_SPHERE[id], builtin: true };
  const c = custom.find((x) => x.id === id);
  if (c) return { id, name: c.name, glyph: c.glyph, sphere: c.sphere, builtin: false };
  return { id, name: "Без навыка", glyph: "home", sphere: "home", builtin: false };
}

export const skillLabel = (id: Skill) => skillInfo(id).name;

/** Все навыки по порядку: встроенные, потом свои. */
export function allSkills(): SkillInfo[] {
  return [...SKILLS.map((s) => skillInfo(s)), ...custom.map((c) => skillInfo(c.id))];
}
