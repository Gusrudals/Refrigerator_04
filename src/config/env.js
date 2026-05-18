import "dotenv/config";

/**
 * @param {string} name
 * @returns {string}
 */
function requireEnv(name) {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(
      `환경 변수 ${name}이(가) 없습니다. .env.example을 참고해 .env 파일을 설정하세요.`,
    );
  }
  return value.trim();
}

/** @returns {string} 서버/스크립트 내부에서만 사용 — 로그·응답·클라이언트에 노출 금지 */
export function getOpenRouterApiKey() {
  return requireEnv("OPENROUTER_API_KEY");
}

/** @returns {{ apiKey: string, baseUrl: string, appName?: string, siteUrl?: string }} */
export function getOpenRouterConfig() {
  const config = {
    apiKey: getOpenRouterApiKey(),
    baseUrl:
      process.env.OPENROUTER_BASE_URL?.trim() ||
      "https://openrouter.ai/api/v1",
  };

  const appName = process.env.OPENROUTER_APP_NAME?.trim();
  const siteUrl = process.env.OPENROUTER_SITE_URL?.trim();

  if (appName) config.appName = appName;
  if (siteUrl) config.siteUrl = siteUrl;

  return config;
}

/** @returns {string} */
export function getVisionModel() {
  return (
    process.env.OPENROUTER_VISION_MODEL?.trim() ||
    "google/gemma-3-27b-it:free"
  );
}

/** @returns {string} */
export function getVisionModelFallback() {
  return (
    process.env.OPENROUTER_VISION_MODEL_FALLBACK?.trim() ||
    "google/gemma-3-27b-it"
  );
}

/** @returns {string[]} */
export function getVisionModelCandidates() {
  const primary = getVisionModel();
  const fallback = getVisionModelFallback();
  return primary === fallback ? [primary] : [primary, fallback];
}

/** @returns {number} */
export function getMaxImageSizeMb() {
  const raw = process.env.MAX_IMAGE_SIZE_MB?.trim();
  const parsed = raw ? Number(raw) : 10;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

/** @returns {number} */
export function getApiPort() {
  const raw = process.env.PORT?.trim();
  const parsed = raw ? Number(raw) : 3001;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3001;
}
