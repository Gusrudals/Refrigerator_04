import { openRouterFetch } from "../src/lib/openrouter.js";

const TEXT_MODEL = "nvidia/nemotron-3-super-120b-a12b:free";
const IMAGE_MODEL = "google/gemini-3.1-flash-lite";

/** 로컬에서 받아 base64로 전달 (OpenRouter/Google이 외부 URL fetch 실패하는 경우 대비) */
const TEST_IMAGE_FETCH_URL = "https://placehold.co/200x200/png?text=RED";

async function loadTestImageDataUrl() {
  const response = await fetch(TEST_IMAGE_FETCH_URL);
  if (!response.ok) {
    throw new Error(`테스트 이미지 다운로드 실패: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const mime = response.headers.get("content-type") ?? "image/png";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function chatCompletion(model, messages) {
  const response = await openRouterFetch("/chat/completions", {
    method: "POST",
    body: JSON.stringify({ model, messages, max_tokens: 512 }),
  });

  const body = await response.json();

  if (!response.ok) {
    const err = new Error(body?.error?.message ?? `HTTP ${response.status}`);
    err.status = response.status;
    err.body = body;
    throw err;
  }

  return body;
}

async function testTextRecognition() {
  console.log("\n========== 텍스트 인식 테스트 ==========");
  console.log(`모델: ${TEXT_MODEL}\n`);

  const prompt =
    "다음 문장을 한국어로 요약해 주세요. 반드시 한 문장으로 답하세요.\n\n" +
    "The refrigerator keeps food fresh by maintaining a low temperature.";

  const result = await chatCompletion(TEXT_MODEL, [
    { role: "user", content: prompt },
  ]);

  const reply = result.choices?.[0]?.message?.content ?? "(응답 없음)";
  const usage = result.usage;

  console.log("요청:", prompt.split("\n\n")[1]);
  console.log("\n응답:", reply.trim());
  if (usage) {
    console.log(
      `\n토큰 — 입력: ${usage.prompt_tokens}, 출력: ${usage.completion_tokens}, 합계: ${usage.total_tokens}`,
    );
  }

  return { ok: true, model: TEXT_MODEL, reply: reply.trim(), usage };
}

async function testImageRecognition() {
  console.log("\n========== 이미지 인식 테스트 ==========");
  console.log(`모델: ${IMAGE_MODEL}\n`);

  const imageDataUrl = await loadTestImageDataUrl();

  const prompt =
    "이 이미지에 무엇이 보이는지 한국어로 간단히 설명해 주세요. 색깔과 글자·도형이 있으면 포함하세요.";

  const result = await chatCompletion(IMAGE_MODEL, [
    {
      role: "user",
      content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ],
    },
  ]);

  const reply = result.choices?.[0]?.message?.content ?? "(응답 없음)";
  const usage = result.usage;

  console.log("이미지: 200x200 PNG (빨간 배경, 'RED' 텍스트, base64 전송)");
  console.log("\n응답:", reply.trim());
  if (usage) {
    console.log(
      `\n토큰 — 입력: ${usage.prompt_tokens}, 출력: ${usage.completion_tokens}, 합계: ${usage.total_tokens}`,
    );
  }

  return { ok: true, model: IMAGE_MODEL, reply: reply.trim(), usage };
}

async function main() {
  const results = { text: null, image: null };

  try {
    results.text = await testTextRecognition();
  } catch (error) {
    console.error("\n[텍스트 테스트 실패]", error.message);
    if (error.body) console.error(JSON.stringify(error.body, null, 2));
    results.text = { ok: false, error: error.message };
  }

  try {
    results.image = await testImageRecognition();
  } catch (error) {
    console.error("\n[이미지 테스트 실패]", error.message);
    if (error.body) console.error(JSON.stringify(error.body, null, 2));
    results.image = { ok: false, error: error.message };
  }

  console.log("\n========== 요약 ==========");
  console.log(
    `텍스트 (${TEXT_MODEL}):`,
    results.text?.ok ? "성공" : `실패 — ${results.text?.error}`,
  );
  console.log(
    `이미지 (${IMAGE_MODEL}):`,
    results.image?.ok ? "성공" : `실패 — ${results.image?.error}`,
  );

  const allOk = results.text?.ok && results.image?.ok;
  process.exit(allOk ? 0 : 1);
}

main();
