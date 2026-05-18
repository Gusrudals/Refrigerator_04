# 02. 1단계 웹앱 구현 및 프로젝트 현황

**작업일:** 2026-05-18  
**최종 갱신:** 2026-05-18  
**상태:** 1단계 구현 완료 · 2·3단계 대기

---

## 1. 작업 개요

Refrigerator_04 프로젝트는 **냉장고 사진 → 재료 인식 → 레시피 추천 → 저장** 3단계 웹앱을 목표로 한다.  
[01-openrouter-api-key-security.md](./01-openrouter-api-key-security.md)에서 마련한 OpenRouter 보안 기반 위에, **PRD 1단계(재료 인식)** 웹앱을 구현했다.

| 구분 | 내용 | 상태 |
|------|------|------|
| A | OpenRouter 키 보안·공통 모듈 | ✅ ([01](./01-openrouter-api-key-security.md)) |
| B | 3단계 PRD (`PRD_step1~3.md`) | ✅ |
| C | **1단계 웹앱** (업로드·인식 API·결과 UI) | ✅ |
| D | 2단계 레시피 생성 | ⏳ 미구현 |
| E | 3단계 프로필·레시피 저장 | ⏳ 미구현 |
| F | Cursor 코드 리뷰어 에이전트 | ✅ |

---

## 2. 1단계 구현 요약 (PRD_step1.md)

### 2.1 달성 기능

| PRD 영역 | 구현 내용 |
|----------|-----------|
| 이미지 입력 | JPG/PNG/WebP, 최대 10MB, 드래그 앤 드롭·파일 선택, 미리보기, 모바일 `capture` |
| 클라이언트 압축 | `browser-image-compression` (max 1920px) |
| 재료 인식 API | `POST /api/ingredients/recognize` — base64 data URL, 서버에서만 OpenRouter 호출 |
| AI 모델 | PRD: `google/gemma-3-27b-it:free` → **엔드포인트 없음 시** `google/gemma-3-27b-it` 자동 폴백 |
| JSON 파싱 | 구조화 응답 파싱, 실패 시 1회 재프롬프트 |
| 결과 UI | 재료 목록·summary, 추가/삭제/이름·수량·상태 편집 |
| 2단계 연계 | `sessionStorage`에 `Step1Result` 저장 → `/recipes.html` 스텁 |
| UX | 로딩 스피너·스켈레톤, 에러 메시지, 개인정보·로깅 고지 |

### 2.2 미구현·스텁 (1단계 범위 외 또는 후속)

- 2단계 실제 레시피 생성 UI/API (`public/recipes.html`은 전달 데이터 확인용만)
- 3단계 프로필·DB 저장
- E2E 자동화 테스트
- 다크 모드 (PRD P2)

---

## 3. 기술 스택

| 레이어 | 기술 |
|--------|------|
| 프론트엔드 | React 19 + Vite 6 |
| 백엔드 | Node.js Express 4 |
| AI | OpenRouter `POST /chat/completions` |
| 검증 | Zod (API 요청), 클라이언트 이미지 검증 |
| 설정 | dotenv, ESM (`"type": "module"`) |

**패키지 버전:** `package.json` `0.2.0`

---

## 4. 프로젝트 구조 (현재)

```
Refrigerator_04/
├── .cursor/
│   └── agents/
│       └── code-reviewer.md      # Cursor 코드 리뷰어 에이전트
├── .env / .env.example
├── .gitignore
├── package.json
├── vite.config.js                # /api → localhost:3001 프록시
├── index.html
├── PRD_step1.md
├── PRD_step2.md
├── PRD_step3.md
├── Prompting/
│   └── 01-openrouter-api-key-security-Prompting.md
├── server/
│   └── index.js                  # Express API + (prod) dist 정적 서빙
├── src/
│   ├── main.jsx / App.jsx / App.css / index.css
│   ├── api/
│   │   └── recognize.js          # 클라이언트 → /api/ingredients/recognize
│   ├── components/
│   │   ├── ImageUpload.jsx
│   │   ├── IngredientList.jsx
│   │   └── PrivacyNotice.jsx
│   ├── config/
│   │   └── env.js
│   ├── lib/
│   │   └── openrouter.js
│   ├── services/
│   │   └── ingredientRecognition.js
│   └── utils/
│       ├── image.js
│       └── step1Storage.js
├── public/
│   └── recipes.html              # 2단계 데이터 전달 확인 스텁
├── scripts/
│   ├── check-env.js
│   ├── test-api.js               # 텍스트·이미지 OpenRouter 스모크
│   ├── test-ingredient-parse.js  # JSON 파싱 단위 테스트
│   └── test-recognize-api.js     # 인식 API 통합 테스트
├── dist/                         # vite build 산출물
└── Report/
    ├── 01-openrouter-api-key-security.md
    └── 02-step1-webapp-implementation.md   ← 본 문서
```

---

## 5. API 및 데이터 계약

### 5.1 `POST /api/ingredients/recognize`

| 항목 | 내용 |
|------|------|
| Request | `{ "image": "data:image/jpeg;base64,...", "locale": "ko" }` |
| 성공 200 | `{ ingredients[], summary, model, usage }` |
| 실패 | `400 INVALID_IMAGE`, `422 PARSE_FAILED`, `502 UPSTREAM_ERROR`, `504 TIMEOUT` |

### 5.2 `Step1Result` (2단계 전달)

```typescript
interface Step1Result {
  ingredients: Ingredient[];
  summary: string;
  imageThumbnail?: string;
  recognizedAt: string;  // ISO 8601
}
```

- 저장 키: `sessionStorage` → `refrigerator_step1_result`
- 「레시피 추천 받기」 클릭 시 저장 후 `/recipes.html` 이동

### 5.3 `GET /api/health`

- `{ "ok": true }` — 서버 기동 확인용

---

## 6. 환경 변수

| 변수 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `OPENROUTER_API_KEY` | ✅ | — | OpenRouter API 키 |
| `OPENROUTER_BASE_URL` | — | `https://openrouter.ai/api/v1` | API 베이스 URL |
| `OPENROUTER_APP_NAME` | — | — | `X-Title` 헤더 |
| `OPENROUTER_SITE_URL` | — | — | `HTTP-Referer` 헤더 |
| `OPENROUTER_VISION_MODEL` | — | `google/gemma-3-27b-it:free` | 1단계 비전 모델 |
| `OPENROUTER_VISION_MODEL_FALLBACK` | — | `google/gemma-3-27b-it` | 무료 모델 불가 시 폴백 |
| `MAX_IMAGE_SIZE_MB` | — | `10` | 서버 측 이미지 크기 상한 |
| `PORT` | — | `3001` | API 서버 포트 |

**2·3단계 (PRD 예정, 미구현)**

| 변수 | 단계 |
|------|------|
| `OPENROUTER_RECIPE_MODEL` | 2 (`deepseek/deepseek-chat-v3.1:free`) |
| `DATABASE_URL` | 3 |

---

## 7. OpenRouter 모델 이슈

| 모델 | OpenRouter 상태 (2026-05-18 검증) |
|------|-----------------------------------|
| `google/gemma-3-27b-it:free` | **404** — No endpoints found |
| `google/gemma-3-27b-it` | **200** — 폴백으로 동작, 소량 과금 가능 |

구현: `getVisionModelCandidates()`가 primary 실패 시 fallback으로 재시도.  
운영 시 `.env`에서 `OPENROUTER_VISION_MODEL`을 사용 가능한 모델로 명시하는 것을 권장한다.

---

## 8. 실행·테스트 방법

### 8.1 개발 서버

```bash
npm install
npm run check-env          # .env 키 로드 확인
npm run dev                # API :3001 + Vite :5173
```

- **앱 URL:** http://localhost:5173  
- **API:** http://localhost:3001 (`/api`는 Vite 프록시)

> **참고:** `npm run dev` 시 3001 포트가 이미 사용 중이면 API 프로세스가 실패할 수 있다.  
> 기존 `node server/index.js` 프로세스를 종료한 뒤 다시 실행한다.

### 8.2 1단계 수동 테스트 절차

1. 브라우저에서 http://localhost:5173 접속
2. 냉장고·식재료 사진 업로드 (또는 드래그 앤 드롭)
3. 「재료 인식하기」 클릭 → 로딩 후 재료 목록·summary 확인
4. 재료 추가/삭제/이름 수정
5. 「레시피 추천 받기」 → `/recipes.html`에서 `Step1Result` 목록 확인

### 8.3 자동화 스크립트

| 명령 | 설명 |
|------|------|
| `npm run test-parse` | JSON 파싱·정규화 단위 테스트 |
| `npm run test-recognize` | 인식 API 통합 (서버 실행 중) |
| `npm run test-api` | OpenRouter 텍스트·이미지 스모크 (기존) |
| `npm run build` | 프론트 프로덕션 빌드 |
| `npm run preview` | build + production 서버 |

### 8.4 검증 결과 (구현 시점)

| 항목 | 결과 |
|------|------|
| `npm run test-parse` | ✅ 3/3 |
| `npm run check-env` | ✅ |
| `npm run build` | ✅ |
| `npm run test-recognize` (API 서버 기동 후) | ✅ HTTP 200 (플레이스홀더 이미지) |
| Gemma free 직접 호출 | ❌ 404 → 폴백으로 해결 |

---

## 9. 보안·운영

1. API 키는 **서버 전용** (`src/lib/openrouter.js`, `.env` Git 제외).
2. 브라우저는 `/api/*`만 호출 — Network 탭에 키 노출 없음.
3. 이미지는 **base64 data URL**로 전송 (외부 URL fetch 실패 방지, [01](./01-openrouter-api-key-security.md)와 동일).
4. UI에 무료 모델 **프롬프트 로깅 가능** 고지 (`PrivacyNotice`).
5. 키 노출 시 [OpenRouter Keys](https://openrouter.ai/keys)에서 재발급.

---

## 10. Cursor 에이전트

| 파일 | 설명 |
|------|------|
| `.cursor/agents/code-reviewer.md` | readonly 코드 리뷰어 — 버그·규칙·성능 제안, `model: inherit` |

---

## 11. 단계별 로드맵

```mermaid
flowchart LR
  S1[1단계 재료 인식] --> S2[2단계 레시피 생성]
  S2 --> S3[3단계 저장·프로필]
  S1 -.->|Step1Result| S2
  S2 -.->|Recipe| S3
```

| 단계 | PRD | 모델/기술 | 상태 |
|------|-----|-----------|------|
| 1 | `PRD_step1.md` | `google/gemma-3-27b-it` (+ free 시도) | ✅ 구현 |
| 2 | `PRD_step2.md` | `deepseek/deepseek-chat-v3.1:free` | ⏳ |
| 3 | `PRD_step3.md` | DB, 프로필 API | ⏳ |

---

## 12. 후속 작업

### 완료 (본 보고서 기준)

- [x] Express API `/api/ingredients/recognize`
- [x] `ingredientRecognition.js` (프롬프트·파싱·재시도·모델 폴백)
- [x] React 업로드·인식·편집 UI
- [x] `Step1Result` → `sessionStorage` + `recipes.html` 스텁
- [x] 테스트 스크립트 (`test-parse`, `test-recognize`)
- [x] `.cursor/agents/code-reviewer.md`

### 예정

- [ ] 2단계: `POST /api/recipes/generate` + 레시피 카드·상세 UI
- [ ] 3단계: 프로필·`SavedRecipe` API 및 「내 레시피」
- [ ] React Router로 1~3단계 단일 SPA 통합 (`recipes.html` 대체)
- [ ] PRD 확정 모델(DeepSeek free) 가용성 검증 및 폴백 정책
- [ ] Git 저장소 초기화·커밋 (사용자 요청 시)
- [ ] [01](./01-openrouter-api-key-security.md) 문서의 「웹앱 구현 대기」 상태 갱신

---

## 13. 관련 문서

| 구분 | 경로 |
|------|------|
| 1단계 PRD | `PRD_step1.md` |
| 2단계 PRD | `PRD_step2.md` |
| 3단계 PRD | `PRD_step3.md` |
| OpenRouter 기반 구축 | `Report/01-openrouter-api-key-security.md` |
| 프롬프트 기록 | `Prompting/01-openrouter-api-key-security-Prompting.md` |

---

## 14. 보고서 목록

| 번호 | 파일명 | 주제 |
|------|--------|------|
| 01 | `01-openrouter-api-key-security.md` | OpenRouter 연동·API 테스트·PRD 기반 구축 |
| 02 | `02-step1-webapp-implementation.md` | 1단계 웹앱 구현·실행·테스트·현황 (본 문서) |

---

*다음 보고서 예: `03-step2-recipe-generation.md` (2단계 구현 완료 시)*
