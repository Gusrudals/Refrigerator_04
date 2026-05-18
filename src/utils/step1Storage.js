const STORAGE_KEY = "refrigerator_step1_result";

/**
 * @typedef {{ name: string; quantity?: string | null; state?: string | null; uncertain?: boolean }} Ingredient
 * @typedef {{ ingredients: Ingredient[]; summary: string; imageThumbnail?: string; recognizedAt: string }} Step1Result
 */

/**
 * @param {Step1Result} result
 */
export function saveStep1Result(result) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
}

/**
 * @returns {Step1Result | null}
 */
export function loadStep1Result() {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearStep1Result() {
  sessionStorage.removeItem(STORAGE_KEY);
}
