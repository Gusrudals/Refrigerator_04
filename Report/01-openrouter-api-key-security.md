# 01. OpenRouter 연동 및 프로젝트 기반 구축

**작업일:** 2026-05-18  
**최종 갱신:** 2026-05-18  
**상태:** 기반 구축 완료 · 웹앱 구현 대기

---

## 1. 작업 개요

Refrigerator_04(냉장고 재료 인식 · 레시피 추천 웹앱) 프로젝트에서 OpenRouter API 키를 안전하게 사용할 기반을 마련하고, **텍스트·이미지 API 동작을 검증**했으며, **3단계 웹앱 PRD**를 작성했다.

| 단계 | 내용 | 상태 |
|------|------|------|
| A | API 키 보안 설정 (`.env`, `.gitignore`, 공통 모듈) | ✅ 완료 |
| B | OpenRouter API 연동 테스트 (텍스트·이미지) | ✅ 완료 |
| C | 3단계 PRD 작성 (`PRD_step1~3.md`) | ✅ 완료 |
| D | 웹앱 1~3단계 구현 | ⏳ 대기 |

---

## 2. 배경

- OpenRouter에서 발급한 API 키를 `.env`의 `OPENROUTER_API_KEY`로 보관
- Git·클라이언트·로그에 키가 노출되지 않도록 사전 차단
- 냉장고 사진 → 재료 인식 → 레시피 생성 → 사용자 저장 플로우를 3단계로 나누어 개발할 계획

---

## 3. 수행 작업

### 3.1 비밀 정보 보호

| 파일 | 설명 |
|------|------|
| `.gitignore` | `.env`, `.env.local` 등 비밀·로컬 설정 파일 Git 제외 |
| `.env.example` | 팀 공유용 템플릿 (실제 키 없음) |

### 3.2 환경 변수 로드

| 파일 | 설명 |
|------|------|
| `src/config/env.js` | `dotenv`로 `.env` 로드, `OPENROUTER_API_KEY` 필수 검증 |
| | `getOpenRouterApiKey()`, `getOpenRouterConfig()` export |

### 3.3 API 호출 래퍼

| 파일 | 설명 |
|------|------|
| `src/lib/openrouter.js` | `openRouterFetch()` — Authorization 헤더에만 키 주입 |
| | 선택: `OPENROUTER_APP_NAME`, `OPENROUTER_SITE_URL` |

### 3.4 검증·테스트 스크립트

| 파일 | npm 스크립트 | 설명 |
|------|--------------|------|
| `scripts/check-env.js` | `npm run check-env` | 환경 변수 로드 확인 (키 마스킹 출력) |
| `scripts/test-api.js` | `npm run test-api` | 텍스트·이미지 모델 OpenRouter 호출 테스트 |

### 3.5 의존성

- `dotenv` (^16.5.0) — Node.js ESM (`"type": "module"`)

### 3.6 PRD 문서 (3단계 웹앱)

| 파일 | 단계 | OpenRouter 모델 (PRD 확정) |
|------|------|---------------------------|
| `PRD_step1.md` | 냉장고 사진 → 재료 인식 | `google/gemma-3-27b-it:free` |
| `PRD_step2.md` | 재료 → 레시피 생성 | `deepseek/deepseek-chat-v3.1:free` |
| `PRD_step3.md` | 프로필 · 레시피 저장 | (DB, AI 없음) |

**단계 간 데이터 계약**

- 1단계 산출: `Step1Result` (`ingredients[]`, `summary`)
- 2단계 산출: `Recipe[]` (제목, 재료, 조리 단계 등)
- 3단계 산출: `Profile`, `SavedRecipe` (영구 저장)

---

## 4. OpenRouter API 테스트 결과

`npm run test-api`로 실제 OpenRouter `POST /chat/completions` 호출을 검증했다.

### 4.1 텍스트 인식

| 항목 | 내용 |
|------|------|
| 모델 | `nvidia/nemotron-3-super-120b-a12b:free` |
| 입력 | `The refrigerator keeps food fresh by maintaining a low temperature.` |
| 결과 | **성공** — 한국어 요약 응답 정상 |
| 토큰 (예시) | 입력 46 / 출력 79 / 합계 125 |

### 4.2 이미지 인식

| 항목 | 내용 |
|------|------|
| 모델 | `google/gemini-3.1-flash-lite` |
| 테스트 이미지 | 200×200 PNG (`RED` 텍스트) |
| 전송 방식 | 로컬 다운로드 후 **base64 data URL** (외부 URL 직접 전달 시 Google provider 400 발생) |
| 결과 | **성공** — 이미지 내용 한국어 설명 |
| 토큰 (예시) | 입력 1117 / 출력 21 / 합계 1138 |

### 4.3 테스트에서 확인한 사항

- `openRouterFetch()` 및 `.env` 키 로드 정상
- 이미지 API는 **외부 이미지 URL**보다 **base64 인라인**이 안정적 → PRD 1단계에 반영됨
- PRD 확정 모델(Gemma, DeepSeek)은 별도 구현·테스트 예정

---

## 5. 프로젝트 구조 (현재)

```
Refrigerator_04/
├── .env                      # API 키 (Git 제외)
├── .env.example
├── .gitignore
├── package.json
├── PRD_step1.md              # 1단계: 재료 인식
├── PRD_step2.md              # 2단계: 레시피 생성
├── PRD_step3.md              # 3단계: 프로필·저장
├── scripts/
│   ├── check-env.js
│   └── test-api.js
├── src/
│   ├── config/
│   │   └── env.js
│   └── lib/
│       └── openrouter.js
└── Report/
    └── 01-openrouter-api-key-security.md   ← 본 문서
```

---

## 6. 환경 변수 목록

| 변수 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `OPENROUTER_API_KEY` | ✅ | — | OpenRouter API 키 |
| `OPENROUTER_BASE_URL` | — | `https://openrouter.ai/api/v1` | API 베이스 URL |
| `OPENROUTER_APP_NAME` | — | — | `X-Title` 헤더 |
| `OPENROUTER_SITE_URL` | — | — | `HTTP-Referer` 헤더 |

**PRD에서 추가 예정 (구현 시)**

| 변수 | 단계 | 설명 |
|------|------|------|
| `OPENROUTER_VISION_MODEL` | 1 | 기본값 `google/gemma-3-27b-it:free` |
| `OPENROUTER_RECIPE_MODEL` | 2 | 기본값 `deepseek/deepseek-chat-v3.1:free` |
| `DATABASE_URL` | 3 | SQLite/PostgreSQL 등 |

---

## 7. 사용 방법

### 환경 확인

```bash
npm run check-env
```

### API 연동 테스트

```bash
npm run test-api
```

### 앱 코드에서 호출 (예시)

```javascript
import { openRouterFetch } from "./src/lib/openrouter.js";

const response = await openRouterFetch("/chat/completions", {
  method: "POST",
  body: JSON.stringify({
    model: "google/gemma-3-27b-it:free",
    messages: [{ role: "user", content: "..." }],
  }),
});
```

---

## 8. 보안 수칙 (준수 사항)

1. **`.env`는 절대 Git에 커밋하지 않는다.**
2. **브라우저(React/Vite 등)에 API 키를 넣지 않는다.** — 백엔드 프록시만 사용
3. **키를 로그·에러·API 응답에 포함하지 않는다.**
4. **문서·공유는 `.env.example` 형식만 사용한다.**
5. 키 노출 시 [OpenRouter Keys](https://openrouter.ai/keys)에서 **재발급**한다.
6. 무료 모델은 OpenRouter 정책상 **프롬프트 로깅**될 수 있음 — UI 고지 권장 (PRD 반영)

---

## 9. 검증 결과 요약

| 항목 | 결과 |
|------|------|
| `npm install` | ✅ |
| `npm run check-env` | ✅ 키 마스킹 출력 |
| `npm run test-api` — 텍스트 | ✅ |
| `npm run test-api` — 이미지 (base64) | ✅ |
| PRD 3종 작성 | ✅ |
| 웹앱 구현 | — 미착수 |

---

## 10. 후속 작업

### 완료

- [x] OpenRouter API 키 보안 구조
- [x] `openRouterFetch` 공통 모듈
- [x] 텍스트·이미지 API 동작 검증 (`test-api.js`)
- [x] 3단계 PRD (`PRD_step1~3.md`)

### 예정 (PRD 기준)

- [ ] Git 저장소 초기화 및 `.gitignore` 확인
- [ ] 1단계: 이미지 업로드 UI + `/api/ingredients/recognize` (Gemma)
- [ ] 2단계: 레시피 생성 API + UI (DeepSeek)
- [ ] 3단계: 프로필·`SavedRecipe` DB 및 「내 레시피」
- [ ] PRD 확정 모델(Gemma, DeepSeek) 연동 테스트 스크립트 추가
- [ ] OpenRouter 키 재발급 (노출 이력 있을 경우)

---

## 11. 관련 문서

| 구분 | 경로 |
|------|------|
| 1단계 PRD | `PRD_step1.md` |
| 2단계 PRD | `PRD_step2.md` |
| 3단계 PRD | `PRD_step3.md` |

---

## 12. 보고서 목록

| 번호 | 파일명 | 주제 |
|------|--------|------|
| 01 | `01-openrouter-api-key-security.md` | OpenRouter 연동·API 테스트·PRD 기반 구축 (본 문서) |

*다음 보고서는 `02-제목.md` 형식으로 `Report/` 폴더에 추가한다. (예: 1단계 구현 완료 보고)*
