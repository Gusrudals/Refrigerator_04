# PRD — 2단계: 재료 기반 레시피 생성

| 항목 | 내용 |
|------|------|
| **문서 버전** | 1.0 |
| **작성일** | 2026-05-18 |
| **프로젝트** | Refrigerator_04 — 냉장고 재료 인식 · 레시피 추천 웹앱 |
| **단계** | Step 2 of 3 |
| **선행 조건** | [PRD_step1.md](./PRD_step1.md) 완료 — `Step1Result` (재료 목록) 확보 |
| **후속 단계** | [PRD_step3.md](./PRD_step3.md) 프로필·레시피 저장 |

---

## 1. 개요

### 1.1 목적

1단계에서 확정한 **재료 목록·요약**을 입력으로, OpenRouter **`deepseek/deepseek-chat-v3.1:free`** 모델이 **실행 가능한 레시피**를 1~3개 생성한다. 사용자는 제목·난이도·조리 시간을 보고 선택·상세 조회할 수 있다.

### 1.2 범위 (In Scope)

- 1단계 `Step1Result` 수신 (라우팅·state·API body)
- 레시피 생성 API (OpenRouter 텍스트 전용)
- 생성 옵션: 인분 수, 요리 스타일(한식/양식 등), 제외 재료
- 레시피 카드 목록 + 상세(재료·단계·팁)
- 로딩·에러·재생성(다시 추천)
- 3단계 저장을 위한 **Recipe** 데이터 구조 정의

### 1.3 범위 외 (Out of Scope — 본 단계)

- DB 영구 저장 (→ 3단계)
- 로그인·프로필 (→ 3단계)
- 이미지 재분석 (→ 1단계)
- 장보기 리스트·외부 쇼핑 연동

---

## 2. 사용자 및 시나리오

### 2.1 핵심 사용자 스토리

| ID | 스토리 | 수용 기준 |
|----|--------|-----------|
| S2-01 | 인식된 재료로 레시피 3개를 본다 | 각 레시피에 제목·시간·난이도 표시 |
| S2-02 | 조건을 바꿔 다시 생성한다 | 인분·스타일 변경 후 재요청 가능 |
| S2-03 | 레시피 상세를 읽고 따라 할 수 있다 | 단계별 번호·재료량 명시 |
| S2-04 | 마음에 드는 레시피를 저장 준비한다 | 「저장」 클릭 시 3단계로 전달 (로그인 없으면 안내) |

---

## 3. 기능 요구사항

### 3.1 입력 (1단계 연계)

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F2-01 | `Step1Result.ingredients` 필수, 최소 1개 | P0 |
| F2-02 | 1단계에서 사용자가 편집한 최종 목록 사용 | P0 |
| F2-03 | `summary`를 프롬프트 컨텍스트에 포함 | P1 |
| F2-04 | 재료 없으면 2단계 진입 차단 + 1단계 복귀 안내 | P0 |

### 3.2 생성 옵션 (UI)

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F2-05 | 인분 수 선택 (1 / 2 / 4, 기본 2) | P1 |
| F2-06 | 요리 스타일 (한식, 양식, 중식, 일식, 상관없음) | P1 |
| F2-07 | 추가 제약 텍스트 (예: 「매운맛 제외」, 「20분 이내」) | P2 |
| F2-08 | 「다시 추천」 — 동일 재료, 다른 레시피 | P1 |

### 3.3 레시피 생성 (AI)

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F2-09 | 모델: `deepseek/deepseek-chat-v3.1:free` 고정 | P0 |
| F2-10 | OpenRouter `POST /chat/completions` (텍스트 only) | P0 |
| F2-11 | 응답 JSON: `recipes` 배열, 길이 1~3 | P0 |
| F2-12 | 각 레시피: 보유 재료 우선 사용, 부족 재료 `missingIngredients` 표시 | P1 |
| F2-13 | 조리 단계는 4~12단계, 각 단계 1~3문장 | P1 |
| F2-14 | 한국어 출력 | P0 |

### 3.4 결과 표시

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F2-15 | 레시피 카드 그리드 (제목, 시간, 난이도, 태그) | P0 |
| F2-16 | 카드 클릭 → 상세 모달/페이지 | P0 |
| F2-17 | 상세: 재료表, steps, tips, missingIngredients | P0 |
| F2-18 | 「저장」 버튼 (3단계 연동) | P0 |
| F2-19 | 「재료 다시 촬영」 → 1단계 | P1 |

---

## 4. API 설계

### 4.1 엔드포인트 (제안)

```
POST /api/recipes/generate
Content-Type: application/json
```

**Request**

```json
{
  "ingredients": [
    { "name": "달걀", "quantity": "6개" },
    { "name": "양파", "quantity": "2개" }
  ],
  "summary": "냉장고에 달걀, 양파, 당근이 있습니다.",
  "servings": 2,
  "cuisineStyle": "korean",
  "constraints": "20분 이내, 매운맛 없음",
  "locale": "ko"
}
```

**Response (성공 200)**

```json
{
  "recipes": [
    {
      "id": "rcp_temp_001",
      "title": "양파 달걀 볶음",
      "description": "간단한 한 그릇 요리",
      "servings": 2,
      "prepTimeMinutes": 10,
      "cookTimeMinutes": 15,
      "difficulty": "easy",
      "tags": ["한식", "볶음"],
      "ingredients": [
        { "name": "달걀", "amount": "3개", "fromFridge": true },
        { "name": "양파", "amount": "1개", "fromFridge": true },
        { "name": "식용유", "amount": "1큰술", "fromFridge": false }
      ],
      "missingIngredients": ["식용유"],
      "steps": [
        "양파를 채 썬다.",
        "팬에 기름을 두르고 양파를 볶는다.",
        "달걀을 풀어 넣고 익힌다."
      ],
      "tips": "약불에서 천천히 볶으면 달걀이 부드럽습니다."
    }
  ],
  "model": "deepseek/deepseek-chat-v3.1:free",
  "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
}
```

**Response (실패)**

| HTTP | code | 설명 |
|------|------|------|
| 400 | `EMPTY_INGREDIENTS` | 재료 목록 비어 있음 |
| 422 | `PARSE_FAILED` | JSON 파싱 실패 |
| 502 | `UPSTREAM_ERROR` | OpenRouter 오류 |

### 4.2 OpenRouter 호출 스펙

| 항목 | 값 |
|------|-----|
| Model | `deepseek/deepseek-chat-v3.1:free` |
| max_tokens | 4096 |
| temperature | 0.7 (다양한 레시피) |

**시스템 프롬프트 (요지)**

- 역할: 가정 요리 레시피 전문가
- 입력 재료만으로 최대한 요리 구성; 부족한 재료는 `missingIngredients`에 명시
- **JSON만** 출력, 스키마 준수
- `recipes` 개수: 기본 3 (토큰 부족 시 2로 폴백)

**사용자 메시지 예시**

```
다음 재료로 2인분 한식 레시피 3가지를 제안해 주세요.
재료: 달걀 6개, 양파 2개, 당근 1개
요약: 냉장고 선반에 달걀, 양파, 당근이 보입니다.
제약: 20분 이내, 매운맛 없음
```

### 4.3 기존 코드 연계

- `openRouterFetch("/chat/completions", …)`
- 신규: `src/services/recipeGeneration.js`
- 1단계 산출 타입: `Step1Result` → 2단계 Request 매핑 레이어

---

## 5. 데이터 모델

### 5.1 Recipe (2단계 산출 · 3단계 저장 대상)

```typescript
interface RecipeIngredient {
  name: string;
  amount: string;
  fromFridge?: boolean;
}

interface Recipe {
  id: string;                    // 클라이언트 임시 ID, 저장 시 서버 UUID 발급
  title: string;
  description?: string;
  servings: number;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  difficulty: "easy" | "medium" | "hard";
  tags?: string[];
  ingredients: RecipeIngredient[];
  missingIngredients?: string[];
  steps: string[];
  tips?: string;
  sourceIngredients: Ingredient[]; // 1단계 스냅샷 (추적용)
  model: string;
  createdAt: string;
}
```

### 5.2 단계 간 데이터 흐름

```mermaid
flowchart LR
  A[Step1: 이미지] --> B[Step1Result]
  B --> C[Step2: Generate API]
  C --> D[Recipe[]]
  D --> E[Step3: Save]
```

---

## 6. UI/UX 요구사항

### 6.1 화면

| 화면 | 구성 |
|------|------|
| 레시피 목록 | 상단: 재료 칩 요약 · 옵션 폼 · 「생성」/「다시 추천」 |
| 로딩 | 「레시피를 구상 중입니다…」 (15~60초 가능) |
| 카드 | 제목, ⏱ 총 시간, 난이도 뱃지, missing 뱃지 |
| 상세 | 탭 또는 스크롤: 재료 / 순서 / 팁 |
| 저장 CTA | 하단 고정 「이 레시피 저장」 |

### 6.2 1단계 ↔ 2단계 네비게이션

- URL 예: `/recipes?from=step1` 또는 state machine `INGREDIENTS → RECIPES`
- 뒤로 가기 시 1단계 재료 편집 상태 유지 (`sessionStorage`)

---

## 7. 비기능 요구사항

| 항목 | 목표 |
|------|------|
| 응답 시간 | P95 ≤ 60초 (긴 레시피·무료 큐) |
| 품질 | 내부 평가: 재료 일치율 ≥ 80% (샘플 20세트) |
| 보안 | 1단계와 동일 — API 키 서버 전용 |
| 면책 | UI 푸터: 「AI 생성 레시피는 참고용이며 알레르기·식이 제한은 사용자가 확인해야 합니다」 |
| 비용 | `deepseek/deepseek-chat-v3.1:free` — OpenRouter 무료 티어 정책 준수 |

---

## 8. 프롬프트·품질 가이드

### 8.1 레시피 품질 체크리스트 (모델 출력 검증)

- [ ] `steps`에 실제 조리 동사 포함
- [ ] `ingredients`에 1단계 재료명과 대응
- [ ] 존재하지 않는 재료를 「냉장고에 있다」고 주장하지 않음
- [ ] `servings`와 재료량 대략 일치

### 8.2 서버 후처리 (권장)

- JSON 스키마 검증 (Zod)
- `id` 서버에서 `crypto.randomUUID()` 재할당
- 금지어·위험 조리법 필터 (선택)

---

## 9. 테스트 계획

| 유형 | 케이스 |
|------|--------|
| 단위 | Request 빌더, Recipe 스키마 검증 |
| 통합 | Mock Step1Result → OpenRouter 실호출 |
| E2E | 1단계 완료 → 생성 → 상세 → 저장 버튼(3단계 스텁) |
| 회귀 | 재료 1개만 있을 때 최소 1개 레시피 |

---

## 10. 마일스톤 및 DoD

| 주차(예시) | 산출물 |
|------------|--------|
| W1 | `/api/recipes/generate` + DeepSeek 연동 |
| W2 | 목록·상세 UI + 옵션 폼 |
| W3 | 재생성·3단계 Recipe 계약 + E2E |

**DoD**

- [ ] 1단계 결과로 레시피 3개 생성 성공 (내부 테스트)
- [ ] `Recipe` 타입이 3단계 PRD와 일치
- [ ] 파싱 실패 시 사용자 메시지 + 재시도

---

## 11. 리스크 및 완화

| 리스크 | 완화 |
|--------|------|
| 환각 재료 | `fromFridge` / `missingIngredients` 분리, UI 강조 |
| 토큰 초과 | 레시피 수 2개로 축소, max_tokens 조정 |
| 무료 모델 불안정 | env로 유료 모델 폴백 |
| 식품 안전 | 면책 문구, 날계육 등 경고 규칙(후처리) |

---

## 12. 부록: 환경 변수 (2단계 추가)

```env
OPENROUTER_RECIPE_MODEL=deepseek/deepseek-chat-v3.1:free
RECIPE_COUNT_DEFAULT=3
```

---

*이전: [PRD_step1.md](./PRD_step1.md) · 다음: [PRD_step3.md](./PRD_step3.md)*
