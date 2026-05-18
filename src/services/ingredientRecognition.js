import { getVisionModelCandidates } from "../config/env.js";
import { openRouterFetch } from "../lib/openrouter.js";

const RECOGNITION_TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = `당신은 냉장고·식재료 사진을 분석하는 전문가입니다.
반드시 아래 JSON 스키마에 맞는 유효한 JSON만 출력하세요. 마크다운, 코드블록, 설명 문장은 금지합니다.

{
  "ingredients": [
    {
      "name": "한국어 재료명 (필수)",
      "quantity": "수량 문자열 또는 null",
      "state": "상태 예: 냉장, 냉동, 개봉 또는 null",
      "uncertain": false
    }
  ],
  "summary": "사진에 보이는 식재료를 한국어로 한 줄 요약"
}

규칙:
- 요리에 쓸 수 있는 식재료만 포함합니다.
- 식재료가 없거나 비식품·흐린 사진이면 ingredients는 빈 배열이고 summary에 사유를 적습니다.
- 확실하지 않은 항목은 uncertain을 true로 합니다.
- 재료명은 한국어로 작성합니다.`;

/**
 * @param {string} raw
 * @returns {unknown}
 */
export function parseRecognitionJson(raw) {
  if (!raw?.trim()) {
    throw new Error("EMPTY_RESPONSE");
  }

  let text = raw.trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    text = fenced[1].trim();
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("NO_JSON_OBJECT");
  }

  return JSON.parse(text.slice(start, end + 1));
}

/**
 * @param {unknown} data
 * @returns {{ ingredients: Array<{ name: string; quantity?: string | null; state?: string | null; uncertain?: boolean }>; summary: string }}
 */
export function normalizeRecognitionResult(data) {
  if (!data || typeof data !== "object") {
    throw new Error("INVALID_SHAPE");
  }

  const record = /** @type {Record<string, unknown>} */ (data);
  const summary =
    typeof record.summary === "string" ? record.summary.trim() : "";

  if (!Array.isArray(record.ingredients)) {
    throw new Error("INVALID_INGREDIENTS");
  }

  const ingredients = record.ingredients.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`INVALID_ITEM_${index}`);
    }
    const row = /** @type {Record<string, unknown>} */ (item);
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name) {
      throw new Error(`MISSING_NAME_${index}`);
    }

    return {
      name,
      quantity:
        typeof row.quantity === "string"
          ? row.quantity.trim() || null
          : row.quantity === null
            ? null
            : undefined,
      state:
        typeof row.state === "string"
          ? row.state.trim() || null
          : row.state === null
            ? null
            : undefined,
      uncertain: Boolean(row.uncertain),
    };
  });

  return { ingredients, summary };
}

/**
 * @param {string} imageDataUrl
 * @param {{ locale?: string }} [options]
 */
function isModelUnavailableError(message, status) {
  return (
    status === 404 ||
    /no endpoints found/i.test(message) ||
    /model.*not found/i.test(message)
  );
}

export async function recognizeIngredients(imageDataUrl, options = {}) {
  const models = getVisionModelCandidates();
  const locale = options.locale ?? "ko";
  let lastParseError = null;
  let lastUpstreamError = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const userText =
        attempt === 0
          ? locale === "ko"
            ? "이 사진에서 요리에 쓸 수 있는 식재료를 모두 찾아 JSON으로 답해 주세요."
            : "Find all cookable ingredients in this photo and respond in JSON only."
          : "이전 응답이 유효한 JSON이 아니었습니다. 설명 없이 위 스키마의 JSON 객체만 다시 출력하세요.";

      const response = await openRouterFetch("/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(RECOGNITION_TIMEOUT_MS),
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          temperature: 0.2,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: userText },
                { type: "image_url", image_url: { url: imageDataUrl } },
              ],
            },
          ],
        }),
      });

      const body = await response.json();

      if (!response.ok) {
        const message =
          typeof body?.error?.message === "string"
            ? body.error.message
            : `HTTP ${response.status}`;

        if (isModelUnavailableError(message, response.status)) {
          lastUpstreamError = new Error(message);
          lastUpstreamError.code = "UPSTREAM_ERROR";
          lastUpstreamError.status = response.status;
          break;
        }

        const err = new Error(message);
        err.code = "UPSTREAM_ERROR";
        err.status = response.status;
        throw err;
      }

      const content = body.choices?.[0]?.message?.content ?? "";

      try {
        const parsed = parseRecognitionJson(content);
        const normalized = normalizeRecognitionResult(parsed);
        return {
          ...normalized,
          model,
          usage: body.usage ?? null,
        };
      } catch (error) {
        lastParseError = error;
      }
    }
  }

  if (lastUpstreamError) {
    throw lastUpstreamError;
  }

  const err = new Error(
    lastParseError instanceof Error
      ? lastParseError.message
      : "PARSE_FAILED",
  );
  err.code = "PARSE_FAILED";
  throw err;
}
