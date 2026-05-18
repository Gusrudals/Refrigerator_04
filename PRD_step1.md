# PRD — 1단계: 냉장고 이미지 입력 및 재료 인식

| 항목 | 내용 |
|------|------|
| **문서 버전** | 1.0 |
| **작성일** | 2026-05-18 |
| **프로젝트** | Refrigerator_04 — 냉장고 재료 인식 · 레시피 추천 웹앱 |
| **단계** | Step 1 of 3 |
| **선행 조건** | OpenRouter API 키 설정 완료 (`src/lib/openrouter.js`, `.env`) |
| **후속 단계** | [PRD_step2.md](./PRD_step2.md) 레시피 생성 |

---

## 1. 개요

### 1.1 목적

사용자가 냉장고(또는 식재료가 보이는) 사진을 업로드하면, **OpenRouter**의 **`google/gemma-3-27b-it:free`** 멀티모달 모델로 사진 속 **식재료를 식별·목록화**한다. 2단계 레시피 생성의 입력 데이터를 확보하는 것이 본 단계의 최종 산출물이다.

### 1.2 범위 (In Scope)

- 웹 UI에서 이미지 업로드(파일 선택·드래그 앤 드롭)
- 클라이언트 측 이미지 검증(형식·용량)
- **백엔드 API**를 통한 OpenRouter 호출 (API 키는 서버만 보유)
- 재료 인식 결과의 구조화(JSON) 및 화면 표시
- 인식 실패·재시도·로딩 상태 UX

### 1.3 범위 외 (Out of Scope — 본 단계)

- 레시피 생성 (→ 2단계)
- 사용자 계정·레시피 저장 (→ 3단계)
- 영양 정보·알레르기·유통기한 OCR
- 다중 사진 배치 처리(향후 확장)

---

## 2. 사용자 및 시나리오

### 2.1 타깃 사용자

- 집에서 요리하는 일반 사용자
- 냉장고 재료로 무엇을 만들지 고민하는 사용자

### 2.2 핵심 사용자 스토리

| ID | 스토리 | 수용 기준 |
|----|--------|-----------|
| S1-01 | 사진을 올리면 재료 목록을 본다 | 10초 이내(일반 네트워크) 결과 또는 명확한 로딩 표시 |
| S1-02 | 인식 결과를 수정·확인한다 | 재료 추가/삭제/이름 수정 후 2단계로 전달 가능 |
| S1-03 | 잘못된 사진을 올렸을 때 안내받는다 | 비식품·흐린 사진 시 안내 메시지 |

---

## 3. 기능 요구사항

### 3.1 이미지 입력

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F1-01 | JPG, JPEG, PNG, WebP 업로드 지원 | P0 |
| F1-02 | 최대 파일 크기 10MB (초과 시 거부) | P0 |
| F1-03 | 드래그 앤 드롭 + 파일 선택 버튼 | P1 |
| F1-04 | 업로드 전 미리보기(썸네일) | P1 |
| F1-05 | 모바일 카메라 촬영(`capture="environment"`) | P2 |

### 3.2 재료 인식 (AI)

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F1-06 | 모델: `google/gemma-3-27b-it:free` 고정 | P0 |
| F1-07 | OpenRouter `POST /chat/completions` 사용 | P0 |
| F1-08 | 이미지는 **base64 data URL**로 전송 (외부 URL fetch 실패 방지) | P0 |
| F1-09 | 응답은 **구조화 JSON**만 허용 (파싱 실패 시 1회 재요청) | P0 |
| F1-10 | 한국어 재료명 우선, 수량·상태(신선/잔량) 가능 시 포함 | P1 |
| F1-11 | 신뢰도 낮은 항목 `uncertain: true` 표시 | P2 |

### 3.3 결과 표시 및 편집

| ID | 요구사항 | 우선순위 |
|----|----------|----------|
| F1-12 | 재료 목록을 카드/리스트 UI로 표시 | P0 |
| F1-13 | 사용자가 항목 추가·삭제·이름 수정 | P1 |
| F1-14 | 「레시피 추천 받기」 버튼으로 2단계 데이터 전달 | P0 |
| F1-15 | 동일 세션 내 「다시 촬영/업로드」 | P1 |

---

## 4. API 설계

### 4.1 엔드포인트 (제안)

```
POST /api/ingredients/recognize
Content-Type: application/json
```

**Request**

```json
{
  "image": "data:image/jpeg;base64,...",
  "locale": "ko"
}
```

**Response (성공 200)**

```json
{
  "ingredients": [
    {
      "name": "달걀",
      "quantity": "6개",
      "state": "냉장",
      "uncertain": false
    },
    {
      "name": "양파",
      "quantity": "2개",
      "state": null,
      "uncertain": true
    }
  ],
  "summary": "냉장고 선반에 달걀, 양파, 당근 등이 보입니다.",
  "model": "google/gemma-3-27b-it:free",
  "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
}
```

**Response (실패)**

| HTTP | code | 설명 |
|------|------|------|
| 400 | `INVALID_IMAGE` | 형식/용량 오류 |
| 422 | `PARSE_FAILED` | 모델 응답 JSON 파싱 실패 |
| 502 | `UPSTREAM_ERROR` | OpenRouter 오류 |
| 504 | `TIMEOUT` | 응답 시간 초과 |

### 4.2 OpenRouter 호출 스펙

| 항목 | 값 |
|------|-----|
| Base URL | `https://openrouter.ai/api/v1` |
| Path | `/chat/completions` |
| Model | `google/gemma-3-27b-it:free` |
| max_tokens | 1024 (조정 가능) |
| temperature | 0.2 (목록 일관성) |

**시스템 프롬프트 (요지)**

- 역할: 냉장고·식재료 사진 분석 전문가
- 출력: **반드시** 아래 JSON 스키마만, 마크다운 코드블록 없음
- 식재료가 없으면 `ingredients: []` 및 `summary`에 사유

**사용자 메시지 (멀티모달)**

```json
{
  "role": "user",
  "content": [
    { "type": "text", "text": "이 사진에서 요리에 쓸 수 있는 식재료를 모두 찾아 JSON으로 답해 주세요." },
    { "type": "image_url", "image_url": { "url": "<data_url>" } }
  ]
}
```

### 4.3 기존 코드 연계

- `src/lib/openrouter.js`의 `openRouterFetch()` 재사용
- 신규: `src/services/ingredientRecognition.js` (프롬프트·파싱·재시도)

---

## 5. 데이터 모델

### 5.1 Ingredient (1단계 산출)

```typescript
interface Ingredient {
  name: string;           // 필수, 한국어
  quantity?: string;      // 예: "3개", "200g"
  state?: string;         // 예: "냉동", "개봉"
  uncertain?: boolean;
}
```

### 5.2 Step1Result (2단계 전달용)

```typescript
interface Step1Result {
  ingredients: Ingredient[];
  summary: string;
  imageThumbnail?: string;  // 선택, UI용
  recognizedAt: string;     // ISO 8601
}
```

- 2단계까지 **클라이언트 state** 또는 `sessionStorage`로 전달 (3단계 DB 연동 전)

---

## 6. UI/UX 요구사항

### 6.1 화면 구성

1. **업로드 영역** — 점선 박스, 아이콘, 「사진 선택」 CTA
2. **로딩** — 스켈레톤 또는 스피너 + 「재료를 분석 중입니다…」
3. **결과** — 재료 칩/리스트, `summary` 한 줄, 편집 버튼
4. **CTA** — 「레시피 추천 받기」(2단계), 비활성: 인식 전·목록 비어 있음

### 6.2 접근성·반응형

- 모바일 퍼스트 (320px~)
- 포커스 가능한 버튼, alt 텍스트(미리보기)
- 다크 모드는 P2

---

## 7. 비기능 요구사항

| 항목 | 목표 |
|------|------|
| 응답 시간 | P95 ≤ 30초 (무료 모델·큐 지연 고려) |
| 가용성 | OpenRouter 장애 시 사용자 친화 메시지 |
| 보안 | API 키 서버 전용; 이미지 서버 로그 최소화·TTL 삭제 권장 |
| 개인정보 | 무료 모델 정책상 프롬프트 로깅 가능 — PRD에 고지 문구 표시 |
| 비용 | `google/gemma-3-27b-it:free` — 요청당 $0 (OpenRouter 정책 변경 시 대체 모델 검토) |

---

## 8. 기술 스택 (권장)

| 레이어 | 권장 |
|--------|------|
| 프론트 | React + Vite (또는 Next.js App Router) |
| 백엔드 | Node.js Express / Next.js Route Handler |
| 이미지 | `browser-image-compression` (업로드 전 리사이즈, max 1920px) |
| 검증 | Zod (요청·응답 스키마) |

---

## 9. 테스트 계획

| 유형 | 케이스 |
|------|--------|
| 단위 | JSON 파싱, 빈 배열, uncertain 플래그 |
| 통합 | 실제 OpenRouter 호출 (`npm run test-api` 패턴 확장) |
| E2E | 샘플 냉장고 이미지 3종 → 목록 노출 → 편집 → 2단계 라우팅 |
| 수동 | 흐린 사진, 빈 냉장고, 식재료 없는 실내 사진 |

---

## 10. 마일스톤 및 완료 정의 (DoD)

| 주차(예시) | 산출물 |
|------------|--------|
| W1 | 업로드 UI + `/api/ingredients/recognize` 스텁 |
| W2 | Gemma 연동 + JSON 파싱 + 결과 화면 |
| W3 | 편집 UX + 2단계 데이터 계약 고정 + 테스트 |

**DoD**

- [ ] 지정 모델로 재료 인식 API 성공률 ≥ 90% (내부 샘플 10장 기준)
- [ ] API 키가 브라우저 네트워크 탭에 노출되지 않음
- [ ] 2단계로 `Step1Result` 전달 문서화 완료

---

## 11. 리스크 및 완화

| 리스크 | 완화 |
|--------|------|
| 무료 모델 rate limit | 로딩 UI, 재시도 백오프, 유료 폴백 모델 env 설정 |
| JSON 비준수 응답 | `response_format` 지원 여부 확인, 실패 시 재프롬프트 1회 |
| 인식 오류 | 사용자 편집 UI 필수 |
| 대용량 이미지 | 클라이언트 리사이즈 |

---

## 12. 부록: 환경 변수 (1단계 추가)

```env
OPENROUTER_VISION_MODEL=google/gemma-3-27b-it:free
MAX_IMAGE_SIZE_MB=10
```

---

*다음 문서: [PRD_step2.md](./PRD_step2.md) — 1단계 재료 정보 기반 레시피 생성*
