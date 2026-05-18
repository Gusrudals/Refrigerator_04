# PRD — 3단계: 사용자 프로필 및 레시피 저장

| 항목 | 내용 |
|------|------|
| **문서 버전** | 1.0 |
| **작성일** | 2026-05-18 |
| **프로젝트** | Refrigerator_04 — 냉장고 재료 인식 · 레시피 추천 웹앱 |
| **단계** | Step 3 of 3 |
| **선행 조건** | [PRD_step1.md](./PRD_step1.md), [PRD_step2.md](./PRD_step2.md) — `Recipe` 생성·선택 가능 |
| **통합 목표** | 1~3단계 E2E: 사진 → 재료 → 레시피 → 저장·재조회 |

---

## 1. 개요

### 1.1 목적

사용자가 **프로필**을 만들고, 2단계에서 마음에 든 **레시피를 영구 저장**·목록 조회·삭제·즐겨찾기할 수 있게 한다. 재방문 시 저장된 레시피를 다시 보는 것이 핵심 가치다.

### 1.2 범위 (In Scope)

- 사용자 프로필 CRUD (닉네임, 선호 설정)
- 레시피 저장·목록·상세·삭제
- 인증 (MVP: 이메일 없이 **로컬 프로필 ID** 또는 **간편 닉네임 + PIN** / 확장: OAuth)
- 저장 시 1·2단계 메타데이터 스냅샷 보관
- 「내 레시피」 대시보드 UI

### 1.3 범위 외 (Out of Scope — MVP)

- 소셜 공유·커뮤니티
- 레시피 수정 후 AI 재생성 (향후)
- 가족 계정·다중 프로필
- 결제·프리미엄

---

## 2. 사용자 및 시나리오

### 2.1 핵심 사용자 스토리

| ID | 스토리 | 수용 기준 |
|----|--------|-----------|
| S3-01 | 처음 방문해 프로필(닉네임)을 만든다 | 1분 이내 완료, 별도 이메일 불필요(MVP) |
| S3-02 | 레시피를 저장하고 나중에 본다 | 저장 후 「내 레시피」에서 동일 내용 조회 |
| S3-03 | 저장한 레시피를 삭제한다 | 확인 모달 후 목록에서 제거 |
| S3-04 | 선호(채식, 알레르기)를 프로필에 넣는다 | 2단계 생성 시 옵션 기본값으로 반영 (P1) |
| S3-05 | 다른 기기에서도 보려면 | (확장) 계정 연동 — MVP는 동일 브라우저 localStorage + 서버 ID |

---

## 3. 기능 요구사항

### 3.1 프로필

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F3-01 | 프로필 생성: `displayName` (필수, 2~20자) | P0 |
| F3-02 | 프로필 ID 발급 (UUID) — 클라이언트·서버 동기화 | P0 |
| F3-03 | 프로필 조회·수정 | P1 |
| F3-04 | 선호 설정: `dietaryPreferences[]`, `allergies[]`, `defaultServings` | P1 |
| F3-05 | 프로필 삭제 시 저장 레시피 함께 삭제 (GDPR 스타일) | P2 |
| F3-06 | (확장) 이메일/OAuth 로그인 | P3 |

### 3.2 레시피 저장

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F3-07 | 2단계 `Recipe` 객체 전체 저장 | P0 |
| F3-08 | 연관 메타: `sourceIngredients`, `recognitionSummary`, `savedAt` | P1 |
| F3-09 | 즐겨찾기 `isFavorite` 토글 | P1 |
| F3-10 | 사용자 메모 `notes` (텍스트) | P2 |
| F3-11 | 썸네일: 1단계 업로드 이미지 URL 또는 축소 저장 (선택) | P2 |

### 3.3 레시피 조회·관리

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F3-12 | 「내 레시피」 목록 (최신순, 즐겨찾기 필터) | P0 |
| F3-13 | 저장 레시피 상세 (2단계와 동일 레이아웃 재사용) | P0 |
| F3-14 | 삭제 (soft delete 또는 hard delete — MVP는 hard) | P0 |
| F3-15 | 빈 상태 일러스트 + 「첫 레시피 만들기」 CTA → 1단계 | P1 |

### 3.4 2단계 연계

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F3-16 | 비로그인(프로필 없음) 시 「저장」 → 프로필 생성 유도 | P0 |
| F3-17 | 저장 성공 토스트 + 「내 레시피」 이동 | P0 |
| F3-18 | 2단계 옵션에 프로필 `defaultServings`, `allergies` 반영 | P1 |

---

## 4. API 설계

### 4.1 인증·식별 (MVP)

**방식 A — 프로필 토큰 (권장 MVP)**

1. `POST /api/profiles` → `{ profileId, token }`
2. 이후 요청 헤더: `Authorization: Bearer <token>` 또는 `X-Profile-Id` + `X-Profile-Token`
3. 토큰은 `httpOnly` 쿠키 저장 권장

**방식 B — 익명 로컬만 (최소)**

- `profileId`를 `localStorage`에 저장, 서버는 ID만 검증
- 보안 낮음 → 데모용

본 PRD는 **방식 A**를 기준으로 한다.

### 4.2 프로필 API

```
POST   /api/profiles
GET    /api/profiles/me
PATCH  /api/profiles/me
DELETE /api/profiles/me
```

**POST /api/profiles — Request**

```json
{
  "displayName": "요리하는민수",
  "dietaryPreferences": ["vegetarian"],
  "allergies": ["땅콩"],
  "defaultServings": 2
}
```

**Response 201**

```json
{
  "profile": {
    "id": "prof_uuid",
    "displayName": "요리하는민수",
    "dietaryPreferences": ["vegetarian"],
    "allergies": ["땅콩"],
    "defaultServings": 2,
    "createdAt": "2026-05-18T12:00:00Z"
  },
  "token": "<session_token>"
}
```

### 4.3 레시피 저장 API

```
POST   /api/recipes/saved
GET    /api/recipes/saved
GET    /api/recipes/saved/:id
PATCH  /api/recipes/saved/:id
DELETE /api/recipes/saved/:id
```

**POST /api/recipes/saved — Request**

```json
{
  "recipe": { /* PRD_step2 Recipe 전체 */ },
  "isFavorite": false,
  "notes": "",
  "meta": {
    "recognitionSummary": "냉장고에 달걀, 양파…",
    "sourceIngredients": [
      { "name": "달걀", "quantity": "6개" }
    ]
  }
}
```

**Response 201**

```json
{
  "savedRecipe": {
    "id": "saved_uuid",
    "profileId": "prof_uuid",
    "recipe": { /* ... */ },
    "isFavorite": false,
    "notes": "",
    "meta": { /* ... */ },
    "savedAt": "2026-05-18T12:05:00Z"
  }
}
```

**GET /api/recipes/saved — Query**

| Param | 설명 |
|-------|------|
| `favorite` | `true` 시 즐겨찾기만 |
| `limit`, `offset` | 페이지네이션 |

---

## 5. 데이터 모델 (영속화)

### 5.1 ERD (개념)

```mermaid
erDiagram
  Profile ||--o{ SavedRecipe : owns
  Profile {
    uuid id PK
    string displayName
    json dietaryPreferences
    json allergies
    int defaultServings
    datetime createdAt
    datetime updatedAt
  }
  SavedRecipe {
    uuid id PK
    uuid profileId FK
    json recipe
    json meta
    boolean isFavorite
    string notes
    datetime savedAt
  }
```

### 5.2 저장소 (권장)

| 환경 | 선택 |
|------|------|
| MVP / 로컬 | SQLite (`better-sqlite3`) 또는 JSON 파일 DB |
| 프로덕션 | PostgreSQL (Supabase, Neon 등) |

### 5.3 Profile

```typescript
interface Profile {
  id: string;
  displayName: string;
  dietaryPreferences?: string[];
  allergies?: string[];
  defaultServings?: number;
  createdAt: string;
  updatedAt: string;
}
```

### 5.4 SavedRecipe

```typescript
interface SavedRecipe {
  id: string;
  profileId: string;
  recipe: Recipe;              // PRD_step2
  meta?: {
    recognitionSummary?: string;
    sourceIngredients?: Ingredient[];
    imageRef?: string;         // 스토리지 키 또는 URL
  };
  isFavorite: boolean;
  notes?: string;
  savedAt: string;
}
```

---

## 6. UI/UX 요구사항

### 6.1 화면 목록

| 경로 | 화면 |
|------|------|
| `/onboarding` | 닉네임·선호 입력 (최초 1회) |
| `/me` | 프로필 요약 + 설정 링크 |
| `/saved` | 내 레시피 목록 |
| `/saved/:id` | 저장 레시피 상세 |

### 6.2 2단계에서 저장 플로우

1. 사용자가 레시피 상세에서 「저장」 클릭
2. 프로필 없음 → `/onboarding?redirect=/recipes&recipeId=…`
3. 프로필 있음 → `POST /api/recipes/saved` → 성공 토스트 → `/saved/:id`

### 6.3 빈 상태·에러

- 저장 목록 비어 있음: 일러스트 + 「냉장고 사진 올리기」
- 401: 세션 만료 → 재온보딩
- 409: 중복 저장 방지 (동일 `recipe.id` + profileId)

---

## 7. 비기능 요구사항

| 항목 | 목표 |
|------|------|
| 데이터 보존 | 사용자 삭제 요청 시 30일 이내 완전 삭제 (정책 명시) |
| 보안 | 프로필 토큰 HttpOnly, CSRF (SameSite), Rate limit 저장 API |
| 성능 | 목록 조회 P95 ≤ 500ms (100건 이하) |
| 백업 | DB 일 1회 스냅샷 (프로덕션) |
| 개인정보 | 알레르기 정보 암호화 at rest (권장) |

---

## 8. 전체 아키텍처 (1~3단계 통합)

```mermaid
flowchart TB
  subgraph Client["웹 클라이언트"]
    U1[이미지 업로드]
    U2[재료 확인]
    U3[레시피 목록/상세]
    U4[프로필/저장함]
  end
  subgraph Server["백엔드 API"]
    A1["/api/ingredients/recognize"]
    A2["/api/recipes/generate"]
    A3["/api/profiles"]
    A4["/api/recipes/saved"]
  end
  subgraph External["OpenRouter"]
    M1["google/gemma-3-27b-it:free"]
    M2["deepseek/deepseek-chat-v3.1:free"]
  end
  subgraph Data["DB"]
    DB[(Profiles + SavedRecipes)]
  end
  U1 --> A1 --> M1
  U2 --> U3
  U3 --> A2 --> M2
  U3 --> A4 --> DB
  U4 --> A3 --> DB
  U4 --> A4
```

### 8.1 모델 매핑 요약

| 단계 | 기능 | OpenRouter Model |
|------|------|------------------|
| 1 | 재료 인식 | `google/gemma-3-27b-it:free` |
| 2 | 레시피 생성 | `deepseek/deepseek-chat-v3.1:free` |
| 3 | — | (DB·비즈니스 로직, AI 없음) |

---

## 9. 프로젝트 구조 (목표)

```
Refrigerator_04/
├── PRD_step1.md
├── PRD_step2.md
├── PRD_step3.md
├── src/
│   ├── config/env.js
│   ├── lib/openrouter.js
│   ├── services/
│   │   ├── ingredientRecognition.js   # Step 1
│   │   └── recipeGeneration.js        # Step 2
│   ├── routes/                        # 또는 app/api/*
│   │   ├── ingredients.js
│   │   ├── recipes.js
│   │   └── profiles.js
│   └── db/
│       ├── schema.sql
│       └── repository.js              # Step 3
├── web/                               # 프론트엔드 (Vite/React)
│   ├── pages/
│   │   ├── Upload.tsx
│   │   ├── Recipes.tsx
│   │   ├── Saved.tsx
│   │   └── Onboarding.tsx
│   └── ...
└── Report/
```

---

## 10. 테스트 계획

| 유형 | 케이스 |
|------|--------|
| API | 프로필 CRUD, 저장·목록·삭제, 타 사용자 접근 거부 |
| E2E | 온보딩 → 1단계 → 2단계 → 저장 → `/saved`에서 확인 |
| 보안 | 타 `profileId` 레시피 조회 403 |
| 회귀 | 2단계 Recipe 스키마 변경 시 migration |

---

## 11. 마일스톤 및 DoD

| 주차(예시) | 산출물 |
|------------|--------|
| W1 | DB 스키마 + Profile API |
| W2 | SavedRecipe API + 「내 레시피」 UI |
| W3 | 2단계 저장 플로우 + E2E + 온보딩 |

**DoD (프로젝트 전체)**

- [ ] 냉장고 사진 → 재료 → 레시피 3개 → 1개 저장 → 재조회 E2E 통과
- [ ] OpenRouter 키가 클라이언트에 노출되지 않음
- [ ] 3개 PRD의 데이터 계약(`Step1Result`, `Recipe`, `SavedRecipe`) 일치

---

## 12. 리스크 및 완화

| 리스크 | 완화 |
|--------|------|
| 익명 프로필 유실 | 토큰·profileId보내기 안내 (확장) |
| DB 스키마 변경 | `recipe` JSON 컬럼 + 스키마 버전 필드 |
| 저장 용량 | 레시피당 크기 상한, 이미지는 참조만 |
| 법적 | 이용약관·개인정보 처리방침 (알레르기 데이터) |

---

## 13. 부록: 환경 변수 (3단계 추가)

```env
DATABASE_URL=file:./data/app.db
SESSION_SECRET=<random>
MAX_SAVED_RECIPES_PER_PROFILE=100
```

---

## 14. 문서 인덱스

| 단계 | 파일 | 핵심 산출 |
|------|------|-----------|
| 1 | [PRD_step1.md](./PRD_step1.md) | `Step1Result`, 재료 인식 |
| 2 | [PRD_step2.md](./PRD_step2.md) | `Recipe[]`, 레시피 생성 |
| 3 | PRD_step3.md (본 문서) | `Profile`, `SavedRecipe` |

---

*전체 플로우 구현 시 Report 폴더에 `03-implementation-stepN.md` 형식으로 진행 보고서를 추가할 수 있다.*
