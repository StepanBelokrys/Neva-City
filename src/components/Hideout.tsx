import { useState } from "react";
import { fmtDay, today } from "../game";
import { newId, type useHideout } from "../store";
import type { Place, Recipe, Reward, Wish } from "../types";
import Sheet from "./Sheet";
import { CheckIcon, Fab, SkillGlyph, TextTabs, plural } from "./ui";

/**
 * Убежище (черновой этап Е): рецепты → список покупок → магазины на карте,
 * желания и подарки, магазин своих наград за накопленный XP.
 */

type H = ReturnType<typeof useHideout>;
type Sec = "recipes" | "shop" | "wishes" | "rewards";

interface Props {
  h: H;
  places: Place[];
  /** Доступно на награды: весь заработанный XP минус потраченный. */
  balance: number;
  onCooked: (r: Recipe) => void;
  onShowPlace: (p: Place) => void;
}

const fmt = new Intl.NumberFormat("ru-RU");

export default function Hideout({ h, places, balance, onCooked, onShowPlace }: Props) {
  const [sec, setSec] = useState<Sec>("recipes");
  const [recipe, setRecipe] = useState<{ r: Recipe; isNew: boolean } | null>(null);
  const [wish, setWish] = useState<{ w: Wish; isNew: boolean } | null>(null);
  const [reward, setReward] = useState<{ r: Reward; isNew: boolean } | null>(null);
  const [shopText, setShopText] = useState("");

  const shopLeft = h.shop.items.filter((x) => !x.done).length;
  const stores = places.filter((p) => p.type === "grocery");

  const add = () => {
    if (sec === "recipes") setRecipe({ r: { id: newId(), title: "", ingredients: [], steps: "", cooked: [], createdAt: today() }, isNew: true });
    else if (sec === "wishes") setWish({ w: { id: newId(), title: "", kind: "wish", done: false }, isNew: true });
    else if (sec === "rewards") setReward({ r: { id: newId(), title: "", cost: 100 }, isNew: true });
    else document.getElementById("shop-input")?.focus();
  };

  return (
    <>
      <div className="subtabs">
        <TextTabs
          label="Разделы убежища"
          value={sec}
          onChange={setSec}
          tabs={[
            { id: "recipes", label: "РЕЦЕПТЫ" },
            { id: "shop", label: "ПОКУПКИ", count: shopLeft },
            { id: "wishes", label: "ЖЕЛАНИЯ" },
            { id: "rewards", label: "НАГРАДЫ" },
          ]}
        />
      </div>

      {sec === "recipes" && (
        <div className="rows">
          {h.recipes.items.length ? (
            h.recipes.items.map((r) => (
              <button className="mrow plain" key={r.id} onClick={() => setRecipe({ r, isNew: false })}>
                <span className="mrow-glyph" aria-hidden="true">
                  <SkillGlyph skill="cook" />
                </span>
                <span className="mrow-body">
                  <span className="mrow-title">{r.title}</span>
                  <span className="mrow-sub">
                    {[r.servings && `${r.servings} порц.`, r.minutes && `${r.minutes} мин`, `${r.ingredients.length} ${plural(r.ingredients.length, "ингредиент", "ингредиента", "ингредиентов")}`, r.cooked.length ? `готовил ${r.cooked.length} раз` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="empty">Рецептов нет. Нажми «+». Каждая готовка качает навык Готовка.</p>
          )}
        </div>
      )}

      {sec === "shop" && (
        <>
          <form
            className="shop-add"
            onSubmit={(e) => {
              e.preventDefault();
              const t = shopText.trim();
              if (!t) return;
              h.shop.upsert({ id: newId(), text: t, done: false });
              setShopText("");
            }}
          >
            <input id="shop-input" className="quick-input" value={shopText} onChange={(e) => setShopText(e.target.value)} placeholder="Добавить в список…" aria-label="Добавить в список покупок" />
          </form>
          <div className="rows">
            {h.shop.items.length ? (
              [...h.shop.items]
                .sort((a, b) => Number(a.done) - Number(b.done))
                .map((x) => (
                  <div className={`mrow shop${x.done ? " done" : ""}`} key={x.id}>
                    <button className="check" aria-label={x.done ? "Вернуть в список" : "Куплено"} aria-pressed={x.done} onClick={() => h.shop.upsert({ ...x, done: !x.done })}>
                      <span>{x.done && <CheckIcon />}</span>
                    </button>
                    <span className="mrow-title">{x.text}</span>
                    <button className="icon-btn" aria-label={`Убрать «${x.text}»`} onClick={() => h.shop.remove(x.id)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                ))
            ) : (
              <p className="empty">Список пуст. Добавь вручную или из рецепта.</p>
            )}
          </div>
          {h.shop.items.some((x) => x.done) && (
            <button className="more-link" onClick={() => h.shop.items.filter((x) => x.done).forEach((x) => h.shop.remove(x.id))}>
              Убрать купленное
            </button>
          )}
          {stores.length > 0 && (
            <>
              <h2 className="overline">ГДЕ КУПИТЬ</h2>
              <div className="chips store-chips">
                {stores.map((p) => (
                  <button className="chip" key={p.id} onClick={() => onShowPlace(p)}>
                    {p.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {sec === "wishes" && (
        <div className="rows">
          {h.wishes.items.length ? (
            [...h.wishes.items]
              .sort((a, b) => Number(a.done) - Number(b.done) || a.kind.localeCompare(b.kind))
              .map((w) => (
                <div className={`mrow${w.done ? " done" : ""}`} key={w.id}>
                  <span className="mrow-glyph" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {w.kind === "gift" ? <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1zm0 0c1.5-3 5-3 5-1s-3 1-5 1z" /> : <path d="M12 3.5l2.6 5.4 5.9.7-4.4 4.1 1.2 5.8L12 16.6l-5.3 2.9 1.2-5.8-4.4-4.1 5.9-.7z" />}
                    </svg>
                  </span>
                  <button className="mrow-body" onClick={() => setWish({ w, isNew: false })}>
                    <span className="mrow-title">{w.title}</span>
                    <span className="mrow-sub">
                      {[w.kind === "gift" ? `подарок${w.forWhom ? ` · ${w.forWhom}` : ""}` : "желание", w.price ? `${fmt.format(w.price)} ₽` : ""].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                  <button className="check" aria-label={w.done ? "Вернуть" : "Исполнено"} aria-pressed={w.done} onClick={() => h.wishes.upsert({ ...w, done: !w.done })}>
                    <span>{w.done && <CheckIcon />}</span>
                  </button>
                </div>
              ))
          ) : (
            <p className="empty">Желаний и подарков нет. Нажми «+».</p>
          )}
        </div>
      )}

      {sec === "rewards" && (
        <>
          <div className="skills-total balance">
            <span className="skills-xp">{fmt.format(balance)}</span>
            <span className="skills-unit">XP на награды</span>
          </div>
          <div className="rows">
            {h.rewards.items.length ? (
              h.rewards.items.map((r) => (
                <div className="mrow reward" key={r.id}>
                  <span className="mrow-glyph" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="M5 9h14l-1.5 11h-11zM9 9V7a3 3 0 0 1 6 0v2" />
                    </svg>
                  </span>
                  <button className="mrow-body" onClick={() => setReward({ r, isNew: false })}>
                    <span className="mrow-title">{r.title}</span>
                    <span className="mrow-sub">{fmt.format(r.cost)} XP</span>
                  </button>
                  <button
                    className="btn btn-ghost small buy-btn"
                    disabled={balance < r.cost}
                    onClick={() => {
                      if (confirm(`Купить «${r.title}» за ${r.cost} XP?`)) h.purchases.upsert({ id: newId(), rewardId: r.id, title: r.title, cost: r.cost, day: today() });
                    }}
                  >
                    КУПИТЬ
                  </button>
                </div>
              ))
            ) : (
              <p className="empty">Наград нет. Нажми «+» и придумай, чем себя порадовать: серия сериала, кафе, новая вещь.</p>
            )}
          </div>
          {h.purchases.items.length > 0 && (
            <>
              <h2 className="overline">КУПЛЕНО</h2>
              <div className="rows">
                {[...h.purchases.items]
                  .reverse()
                  .slice(0, 10)
                  .map((p) => (
                    <div className="brief-time" key={p.id}>
                      <span className="tl-time">{fmtDay(p.day)}</span>
                      <span className="mrow-title">{p.title}</span>
                      <span className="ach-prog">−{p.cost}</span>
                    </div>
                  ))}
              </div>
            </>
          )}
        </>
      )}

      <div className="page-fab">
        <Fab label={sec === "recipes" ? "Новый рецепт" : sec === "shop" ? "Добавить в покупки" : sec === "wishes" ? "Новое желание" : "Новая награда"} onClick={add} />
      </div>

      {recipe && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setRecipe(null)}>
          <RecipeForm
            key={recipe.r.id}
            initial={recipe.r}
            isNew={recipe.isNew}
            onCancel={() => setRecipe(null)}
            onSave={(r) => {
              h.recipes.upsert(r);
              setRecipe(null);
            }}
            onDelete={(r) => {
              h.recipes.remove(r.id);
              setRecipe(null);
            }}
            onToShop={(r) => {
              const have = new Set(h.shop.items.filter((x) => !x.done).map((x) => x.text.toLowerCase()));
              h.shop.commit((prev) => [...prev, ...r.ingredients.filter((i) => !have.has(i.toLowerCase())).map((text) => ({ id: newId(), text, done: false, recipeId: r.id }))]);
              setRecipe(null);
              setSec("shop");
            }}
            onCooked={(r) => {
              const next = { ...r, cooked: [...r.cooked, today()] };
              h.recipes.upsert(next);
              setRecipe(null);
              onCooked(next);
            }}
          />
        </div>
      )}
      {wish && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setWish(null)}>
          <WishForm
            key={wish.w.id}
            initial={wish.w}
            isNew={wish.isNew}
            onCancel={() => setWish(null)}
            onSave={(w) => {
              h.wishes.upsert(w);
              setWish(null);
            }}
            onDelete={(w) => {
              h.wishes.remove(w.id);
              setWish(null);
            }}
          />
        </div>
      )}
      {reward && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setReward(null)}>
          <RewardForm
            key={reward.r.id}
            initial={reward.r}
            isNew={reward.isNew}
            onCancel={() => setReward(null)}
            onSave={(r) => {
              h.rewards.upsert(r);
              setReward(null);
            }}
            onDelete={(r) => {
              h.rewards.remove(r.id);
              setReward(null);
            }}
          />
        </div>
      )}
    </>
  );
}

function FormButtons({ isNew, onCancel, onDelete, what }: { isNew: boolean; onCancel: () => void; onDelete: () => void; what: string }) {
  return (
    <>
      <div className="btn-grid">
        <button type="submit" className="btn btn-accent">
          {isNew ? "ДОБАВИТЬ" : "СОХРАНИТЬ"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          ОТМЕНА
        </button>
      </div>
      {!isNew && (
        <div className="route-row">
          <button type="button" className="danger" onClick={() => confirm(`Удалить ${what}?`) && onDelete()}>
            Удалить
          </button>
        </div>
      )}
    </>
  );
}

function RecipeForm({
  initial,
  isNew,
  onSave,
  onCancel,
  onDelete,
  onToShop,
  onCooked,
}: {
  initial: Recipe;
  isNew: boolean;
  onSave: (r: Recipe) => void;
  onCancel: () => void;
  onDelete: (r: Recipe) => void;
  onToShop: (r: Recipe) => void;
  onCooked: (r: Recipe) => void;
}) {
  const [title, setTitle] = useState(initial.title);
  const [servings, setServings] = useState(initial.servings ? String(initial.servings) : "");
  const [minutes, setMinutes] = useState(initial.minutes ? String(initial.minutes) : "");
  const [ingredients, setIngredients] = useState(initial.ingredients.join("\n"));
  const [steps, setSteps] = useState(initial.steps);
  const current = (): Recipe => ({
    ...initial,
    title: title.trim(),
    servings: Number(servings) || undefined,
    minutes: Number(minutes) || undefined,
    ingredients: ingredients
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
    steps: steps.trim(),
  });
  return (
    <Sheet label={isNew ? "Новый рецепт" : "Рецепт"} onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onSave(current());
        }}
      >
        <h1 className="form-title">{isNew ? "Новый рецепт" : "Рецепт"}</h1>
        {!isNew && (
          <div className="btn-grid">
            <button type="button" className="btn btn-ghost" onClick={() => onToShop(current())} disabled={!current().ingredients.length}>
              В ПОКУПКИ
            </button>
            <button type="button" className="btn btn-accent" onClick={() => onCooked(current())}>
              ПРИГОТОВИЛ
            </button>
          </div>
        )}
        <label className="field">
          <span className="caption">Название</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например, борщ" maxLength={80} required autoFocus={isNew} />
        </label>
        <div className="field-row two">
          <label className="field">
            <span className="caption">Порций</span>
            <input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className="field">
            <span className="caption">Минут</span>
            <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))} />
          </label>
        </div>
        <label className="field">
          <span className="caption">Ингредиенты, по одному в строке</span>
          <textarea value={ingredients} onChange={(e) => setIngredients(e.target.value)} rows={5} placeholder={"Свёкла 2 шт\nКапуста 300 г"} />
        </label>
        <label className="field">
          <span className="caption">Как готовить</span>
          <textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={5} />
        </label>
        {initial.cooked.length > 0 && <p className="field-hint">Готовил {initial.cooked.length} раз, последний — {fmtDay(initial.cooked[initial.cooked.length - 1])}</p>}
        <FormButtons isNew={isNew} onCancel={onCancel} onDelete={() => onDelete(initial)} what={`рецепт «${initial.title}»`} />
      </form>
    </Sheet>
  );
}

function WishForm({ initial, isNew, onSave, onCancel, onDelete }: { initial: Wish; isNew: boolean; onSave: (w: Wish) => void; onCancel: () => void; onDelete: (w: Wish) => void }) {
  const [title, setTitle] = useState(initial.title);
  const [kind, setKind] = useState(initial.kind);
  const [forWhom, setForWhom] = useState(initial.forWhom ?? "");
  const [price, setPrice] = useState(initial.price ? String(initial.price) : "");
  const [link, setLink] = useState(initial.link ?? "");
  return (
    <Sheet label={isNew ? "Новое желание" : "Желание"} onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (t) onSave({ ...initial, title: t, kind, forWhom: kind === "gift" ? forWhom.trim() || undefined : undefined, price: Number(price) || undefined, link: link.trim() || undefined });
        }}
      >
        <h1 className="form-title">{isNew ? "Новое желание" : kind === "gift" ? "Подарок" : "Желание"}</h1>
        <div className="pill-grid two" role="radiogroup" aria-label="Что это">
          <button type="button" role="radio" aria-checked={kind === "wish"} className={kind === "wish" ? "on" : ""} onClick={() => setKind("wish")}>
            Себе
          </button>
          <button type="button" role="radio" aria-checked={kind === "gift"} className={kind === "gift" ? "on" : ""} onClick={() => setKind("gift")}>
            Подарок
          </button>
        </div>
        <label className="field">
          <span className="caption">Что</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required autoFocus={isNew} />
        </label>
        {kind === "gift" && (
          <label className="field">
            <span className="caption">Кому</span>
            <input value={forWhom} onChange={(e) => setForWhom(e.target.value)} maxLength={40} placeholder="Например, Аня, ДР 25 дек" />
          </label>
        )}
        <label className="field">
          <span className="caption">Цена, ₽</span>
          <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
        </label>
        <label className="field">
          <span className="caption">Ссылка</span>
          <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        </label>
        {initial.link && (
          <a className="more-link" href={initial.link} target="_blank" rel="noreferrer">
            Открыть ссылку
          </a>
        )}
        <FormButtons isNew={isNew} onCancel={onCancel} onDelete={() => onDelete(initial)} what={`«${initial.title}»`} />
      </form>
    </Sheet>
  );
}

function RewardForm({ initial, isNew, onSave, onCancel, onDelete }: { initial: Reward; isNew: boolean; onSave: (r: Reward) => void; onCancel: () => void; onDelete: (r: Reward) => void }) {
  const [title, setTitle] = useState(initial.title);
  const [cost, setCost] = useState(initial.cost);
  return (
    <Sheet label={isNew ? "Новая награда" : "Награда"} onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (t) onSave({ ...initial, title: t, cost });
        }}
      >
        <h1 className="form-title">{isNew ? "Новая награда" : "Награда"}</h1>
        <label className="field">
          <span className="caption">Чем себя порадовать</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required autoFocus={isNew} placeholder="Например, вечер сериала" />
        </label>
        <div className="field">
          <span className="caption">Цена в XP</span>
          <div className="pill-grid four" role="radiogroup" aria-label="Цена">
            {[50, 100, 250, 500].map((v) => (
              <button type="button" key={v} role="radio" aria-checked={v === cost} className={v === cost ? "on" : ""} onClick={() => setCost(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <FormButtons isNew={isNew} onCancel={onCancel} onDelete={() => onDelete(initial)} what={`награду «${initial.title}»`} />
      </form>
    </Sheet>
  );
}
