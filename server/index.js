import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { getApiPort, getMaxImageSizeMb } from "../src/config/env.js";
import { recognizeIngredients } from "../src/services/ingredientRecognition.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const distPath = path.join(projectRoot, "dist");

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const requestSchema = z.object({
  image: z.string().min(1),
  locale: z.string().optional().default("ko"),
});

/**
 * @param {string} dataUrl
 */
function validateImageDataUrl(dataUrl) {
  const match = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl,
  );
  if (!match) {
    return { ok: false, code: "INVALID_IMAGE", message: "올바른 이미지 data URL이 아닙니다." };
  }

  const mime = match[1].toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    return {
      ok: false,
      code: "INVALID_IMAGE",
      message: "JPG, PNG, WebP 형식만 지원합니다.",
    };
  }

  const maxBytes = getMaxImageSizeMb() * 1024 * 1024;
  const base64Length = match[2].length;
  const estimatedBytes = Math.ceil((base64Length * 3) / 4);
  if (estimatedBytes > maxBytes) {
    return {
      ok: false,
      code: "INVALID_IMAGE",
      message: `이미지 크기는 최대 ${getMaxImageSizeMb()}MB까지 가능합니다.`,
    };
  }

  return { ok: true, mime };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));

app.post("/api/ingredients/recognize", async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      code: "INVALID_IMAGE",
      message: "요청 형식이 올바르지 않습니다.",
    });
  }

  const imageCheck = validateImageDataUrl(parsed.data.image);
  if (!imageCheck.ok) {
    return res.status(400).json({
      code: imageCheck.code,
      message: imageCheck.message,
    });
  }

  try {
    const result = await recognizeIngredients(parsed.data.image, {
      locale: parsed.data.locale,
    });

    return res.json({
      ingredients: result.ingredients,
      summary: result.summary,
      model: result.model,
      usage: result.usage ?? {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
    });
  } catch (error) {
    const err = /** @type {Error & { code?: string; status?: number }} */ (
      error
    );

    if (err.name === "TimeoutError" || err.message?.includes("timeout")) {
      return res.status(504).json({
        code: "TIMEOUT",
        message: "재료 인식 요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.",
      });
    }

    if (err.code === "PARSE_FAILED") {
      return res.status(422).json({
        code: "PARSE_FAILED",
        message: "AI 응답을 해석하지 못했습니다. 다른 사진으로 다시 시도해 주세요.",
      });
    }

    return res.status(502).json({
      code: "UPSTREAM_ERROR",
      message:
        err.message ||
        "재료 인식 서비스에 일시적인 오류가 있습니다. 잠시 후 다시 시도해 주세요.",
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(distPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

const port = getApiPort();
app.listen(port, () => {
  console.log(`API 서버: http://localhost:${port}`);
});
