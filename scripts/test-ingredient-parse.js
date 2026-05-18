import assert from "node:assert/strict";
import {
  normalizeRecognitionResult,
  parseRecognitionJson,
} from "../src/services/ingredientRecognition.js";

function testParsePlainJson() {
  const raw = `{"ingredients":[{"name":"달걀","quantity":"6개","state":"냉장","uncertain":false}],"summary":"달걀이 보입니다."}`;
  const parsed = parseRecognitionJson(raw);
  const result = normalizeRecognitionResult(parsed);
  assert.equal(result.ingredients.length, 1);
  assert.equal(result.ingredients[0].name, "달걀");
  assert.equal(result.summary, "달걀이 보입니다.");
}

function testParseFencedJson() {
  const raw =
    '```json\n{"ingredients":[],"summary":"식재료가 보이지 않습니다."}\n```';
  const parsed = parseRecognitionJson(raw);
  const result = normalizeRecognitionResult(parsed);
  assert.equal(result.ingredients.length, 0);
}

function testUncertainFlag() {
  const raw = `{"ingredients":[{"name":"양파","uncertain":true}],"summary":"양파로 추정"}`;
  const result = normalizeRecognitionResult(parseRecognitionJson(raw));
  assert.equal(result.ingredients[0].uncertain, true);
}

let failed = false;
for (const [name, fn] of [
  ["plain JSON", testParsePlainJson],
  ["fenced JSON", testParseFencedJson],
  ["uncertain flag", testUncertainFlag],
]) {
  try {
    fn();
    console.log(`✓ ${name}`);
  } catch (error) {
    failed = true;
    console.error(`✗ ${name}:`, error.message);
  }
}

process.exit(failed ? 1 : 0);
