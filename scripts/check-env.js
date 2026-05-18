import { getOpenRouterConfig } from "../src/config/env.js";

try {
  const { apiKey, baseUrl } = getOpenRouterConfig();
  const masked =
    apiKey.length <= 8
      ? "****"
      : `${apiKey.slice(0, 7)}…${apiKey.slice(-4)}`;

  console.log("환경 변수 로드 성공");
  console.log(`  OPENROUTER_API_KEY: ${masked}`);
  console.log(`  OPENROUTER_BASE_URL: ${baseUrl}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
