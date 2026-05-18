/**
 * @param {{
 *   ingredients: Array<{ id: string; name: string; quantity?: string | null; state?: string | null; uncertain?: boolean }>;
 *   onChange: (ingredients: Array<{ id: string; name: string; quantity?: string | null; state?: string | null; uncertain?: boolean }>) => void;
 * }} props
 */
export default function IngredientList({ ingredients, onChange }) {
  const update = (id, patch) => {
    onChange(
      ingredients.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    );
  };

  const remove = (id) => {
    onChange(ingredients.filter((item) => item.id !== id));
  };

  const add = () => {
    onChange([
      ...ingredients,
      {
        id: crypto.randomUUID(),
        name: "",
        quantity: null,
        state: null,
        uncertain: false,
      },
    ]);
  };

  return (
    <section className="ingredients-section" aria-label="인식된 재료 목록">
      <ul className="ingredient-list">
        {ingredients.map((item) => (
          <li key={item.id} className="ingredient-card">
            <div className="ingredient-fields">
              <label className="field">
                <span className="field-label">재료명</span>
                <input
                  type="text"
                  value={item.name}
                  placeholder="예: 달걀"
                  onChange={(e) => update(item.id, { name: e.target.value })}
                />
              </label>
              <label className="field field--sm">
                <span className="field-label">수량</span>
                <input
                  type="text"
                  value={item.quantity ?? ""}
                  placeholder="예: 3개"
                  onChange={(e) =>
                    update(item.id, {
                      quantity: e.target.value.trim() || null,
                    })
                  }
                />
              </label>
              <label className="field field--sm">
                <span className="field-label">상태</span>
                <input
                  type="text"
                  value={item.state ?? ""}
                  placeholder="예: 냉장"
                  onChange={(e) =>
                    update(item.id, {
                      state: e.target.value.trim() || null,
                    })
                  }
                />
              </label>
            </div>
            <div className="ingredient-actions">
              {item.uncertain && (
                <span className="badge badge--warning" title="인식 불확실">
                  ?
                </span>
              )}
              <button
                type="button"
                className="btn-icon"
                aria-label={`${item.name || "재료"} 삭제`}
                onClick={() => remove(item.id)}
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>

      <button type="button" className="btn btn-ghost" onClick={add}>
        + 재료 추가
      </button>
    </section>
  );
}
