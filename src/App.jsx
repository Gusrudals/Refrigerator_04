import { useCallback, useState } from "react";
import { recognizeIngredients } from "./api/recognize.js";
import ImageUpload from "./components/ImageUpload.jsx";
import IngredientList from "./components/IngredientList.jsx";
import PrivacyNotice from "./components/PrivacyNotice.jsx";
import { saveStep1Result } from "./utils/step1Storage.js";
import "./App.css";

function toEditableIngredients(data) {
  return (data.ingredients ?? []).map((item) => ({
    id: crypto.randomUUID(),
    name: item.name,
    quantity: item.quantity ?? null,
    state: item.state ?? null,
    uncertain: Boolean(item.uncertain),
  }));
}

export default function App() {
  const [preview, setPreview] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [summary, setSummary] = useState("");
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState(null);

  const resetUpload = useCallback(() => {
    setPreview(null);
    setIngredients([]);
    setSummary("");
    setPhase("idle");
    setError(null);
  }, []);

  const runRecognition = useCallback(async () => {
    if (!preview) return;
    setPhase("loading");
    setError(null);

    try {
      const data = await recognizeIngredients(preview);
      const list = toEditableIngredients(data);
      setIngredients(list);
      setSummary(data.summary ?? "");
      setPhase("results");

      if (list.length === 0) {
        setError(
          data.summary ||
            "식재료를 찾지 못했습니다. 더 선명한 냉장고 사진으로 다시 시도해 주세요.",
        );
      }
    } catch (err) {
      setPhase("idle");
      setError(
        err instanceof Error ? err.message : "재료 인식에 실패했습니다.",
      );
    }
  }, [preview]);

  const goToRecipes = () => {
    const valid = ingredients.filter((i) => i.name.trim());
    if (valid.length === 0) return;

    saveStep1Result({
      ingredients: valid.map(({ name, quantity, state, uncertain }) => ({
        name: name.trim(),
        quantity,
        state,
        uncertain,
      })),
      summary,
      imageThumbnail: preview ?? undefined,
      recognizedAt: new Date().toISOString(),
    });

    window.location.href = "/recipes.html";
  };

  const canRecognize = Boolean(preview) && phase !== "loading";
  const canProceed =
    phase === "results" &&
    ingredients.some((i) => i.name.trim());

  return (
    <div className="app">
      <header className="header">
        <p className="eyebrow">Refrigerator · Step 1</p>
        <h1>냉장고 재료 인식</h1>
        <p className="subtitle">
          사진을 올리면 AI가 식재료를 찾아 드립니다. 확인 후 레시피 추천으로
          이어갈 수 있습니다.
        </p>
      </header>

      <main className="main">
        <ImageUpload
          preview={preview}
          onPreview={(dataUrl) => {
            setPreview(dataUrl);
            setIngredients([]);
            setSummary("");
            setPhase("idle");
            setError(null);
          }}
          onError={setError}
          disabled={phase === "loading"}
        />

        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        {preview && phase !== "results" && (
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canRecognize}
              onClick={runRecognition}
            >
              {phase === "loading" ? "재료를 분석 중입니다…" : "재료 인식하기"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={phase === "loading"}
              onClick={resetUpload}
            >
              다시 업로드
            </button>
          </div>
        )}

        {phase === "loading" && (
          <div className="loading-panel" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <p>재료를 분석 중입니다…</p>
            <div className="skeleton-list">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton-card" />
              ))}
            </div>
          </div>
        )}

        {phase === "results" && (
          <>
            {summary && <p className="summary">{summary}</p>}
            <IngredientList
              ingredients={ingredients}
              onChange={setIngredients}
            />
            <div className="actions-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canProceed}
                onClick={goToRecipes}
              >
                레시피 추천 받기
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={resetUpload}
              >
                다시 촬영/업로드
              </button>
            </div>
          </>
        )}

        <PrivacyNotice />
      </main>
    </div>
  );
}
