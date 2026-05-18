/**
 * @param {string} imageDataUrl
 * @returns {Promise<{ ingredients: import('../utils/step1Storage.js').Ingredient[]; summary: string; model: string }>}
 */
export async function recognizeIngredients(imageDataUrl) {
  const response = await fetch("/api/ingredients/recognize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: imageDataUrl, locale: "ko" }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof body.message === "string"
        ? body.message
        : "재료 인식에 실패했습니다.";
    throw new Error(message);
  }

  return body;
}
