import { getOpenRouterConfig } from "../config/env.js";

/**
 * OpenRouter API 호출용 fetch 래퍼.
 * API 키는 Authorization 헤더에만 넣으며, 호출부에서 키를 직접 다루지 않습니다.
 *
 * @param {string} path - 예: "/chat/completions"
 * @param {RequestInit} [init]
 */
export async function openRouterFetch(path, init = {}) {
  const { apiKey, baseUrl, appName, siteUrl } = getOpenRouterConfig();

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${apiKey}`);
  headers.set("Content-Type", "application/json");

  if (appName) headers.set("X-Title", appName);
  if (siteUrl) headers.set("HTTP-Referer", siteUrl);

  const url = path.startsWith("http") ? path : `${baseUrl}${path}`;

  return fetch(url, { ...init, headers });
}
