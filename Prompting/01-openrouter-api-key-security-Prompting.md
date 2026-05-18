# API key security in .env file
_Exported on 5/18/2026 at 16:10:41 GMT+9 from Cursor (3.4.20)_

---

**User**

OpenRouter에서 받은 API키를 .env파일로 저장했어. 이 키를안전하게 사용할 수 있도록 준비해 

---

**Cursor**

OpenRouter API 키를 안전하게 쓰도록 프로젝트 구조와 현재 설정을 확인합니다.


프로젝트가 거의 비어 있어 `.env` 보호와 안전한 키 로딩 구조를 추가합니다.


OpenRouter API 키를 안전하게 쓰기 위한 기본 구성을 마쳤습니다.

## 적용한 내용

| 파일 | 역할 |
|------|------|
| `.gitignore` | `.env` 등 비밀 파일이 Git에 올라가지 않도록 차단 |
| `.env.example` | 팀원용 템플릿(실제 키 없음) |
| `src/config/env.js` | `.env`에서 키를 읽고, 없으면 명확한 오류 |
| `src/lib/openrouter.js` | API 호출 시 키를 헤더에만 넣는 래퍼 |
| `scripts/check-env.js` | 키 전체를 출력하지 않고 마스킹해 확인 |

`npm run check-env`로 로드가 정상인지 확인했습니다.

## 사용 방법

앱/스크립트에서는 키 문자열을 직접 쓰지 말고 설정 모듈을 거치세요.

```javascript
import { openRouterFetch } from "./src/lib/openrouter.js";

const response = await openRouterFetch("/chat/completions", {
  method: "POST",
  body: JSON.stringify({
    model: "openai/gpt-4o-mini",
    messages: [{ role: "user", content: "안녕하세요" }],
  }),
});
```

## 보안 수칙

1. **`.env`는 절대 커밋하지 마세요** — 공유는 `.env.example`만 사용합니다.
2. **브라우저(React/Vite 클라이언트)에 키를 넣지 마세요** — `VITE_` 접두사 변수도 노출됩니다. 서버·Node 스크립트에서만 사용하세요.
3. **키는 로그·에러 메시지·API 응답에 넣지 마세요** — `check-env`처럼 마스킹만 허용합니다.

## 중요: 키 재발급 권장

이 대화에서 `.env` 내용이 노출되었을 수 있습니다. [OpenRouter Keys](https://openrouter.ai/keys)에서 기존 키를 폐기하고 새 키를 발급한 뒤 `.env`의 `OPENROUTER_API_KEY`만 교체하는 것을 권장합니다.

Git 저장소를 쓰실 예정이면 `git init` 후 첫 커밋 전에 `.gitignore`가 포함됐는지 한 번 더 확인하면 됩니다. 프론트엔드(React 등)나 Python으로 이어서 구성할지 알려주시면 그 스택에 맞게 연결해 드리겠습니다.

---

**User**

Report 폴더에 작업내용에 대해 보고서 파일 만들어줘 파일명은 번호로 시작하게 해서 추후에 계속 파일을 추가하고 순서대로 내가 볼수 있게 하자

---

**Cursor**

Report 폴더에 첫 번째 작업 보고서를 작성합니다.


`Report` 폴더에 첫 번째 보고서를 만들어 두었습니다.

**파일:** `Report/01-openrouter-api-key-security.md`

**포함 내용**
- 작업 개요·배경
- 생성·수정한 파일 목록 (`.gitignore`, `.env.example`, `env.js`, `openrouter.js` 등)
- 프로젝트 구조
- 환경 변수 표
- 사용 방법 (`npm run check-env`, API 호출 예시)
- 보안 수칙
- 후속 작업 체크리스트
- 보고서 목록 표 (01번 기록)

**이후 추가 규칙**
- 파일명: `02-주제.md`, `03-주제.md` … (앞 번호 2자리로 정렬)
- 각 보고서 맨 아래 «보고서 목록» 표에 새 행을 추가하면 순서대로 추적하기 쉽습니다.

다음 작업이 끝나면 같은 형식으로 `02-...md`를 이어서 작성하면 됩니다.

---

**User**

이제 준비된 API가 실제로 작동하는지 테스트해 줘.
이미지 인식은 Google: Gemini 3.1 Flash Lite 모델을 이용하고,
텍스트 인식은 nvidia/nemotron-3-super-120b-a12b:free 모델을 이용할 거야.
API를 통한 텍스트와 이미지 인식을 각각 테스트해서 실행 결과를 알려줘.


---

**Cursor**

OpenRouter API로 텍스트·이미지 인식 테스트를 진행합니다. 모델 ID와 기존 코드를 확인합니다.


텍스트·이미지 API 테스트 스크립트를 작성하고 실행합니다.


텍스트 테스트는 성공했습니다. 이미지 URL 접근 문제로 base64 인라인 이미지로 재시도합니다.


API 테스트를 실행했고, **텍스트·이미지 모두 정상 동작**했습니다.

---

## 1. 텍스트 인식 — `nvidia/nemotron-3-super-120b-a12b:free`

| 항목 | 내용 |
|------|------|
| 상태 | **성공** |
| 입력 | `The refrigerator keeps food fresh by maintaining a low temperature.` |
| 모델 응답 | 냉장고는 낮은 온도를 유지함으로써 식품을 신선하게 보관한다. |
| 토큰 | 입력 46 / 출력 79 / 합계 125 |

영문 문장을 한국어로 요약·인식하는 데 문제 없었습니다.

---

## 2. 이미지 인식 — `google/gemini-3.1-flash-lite`

| 항목 | 내용 |
|------|------|
| 상태 | **성공** |
| 테스트 이미지 | 200×200 PNG (빨간/회색 배경 + `RED` 텍스트) |
| 전송 방식 | base64 data URL (API에 직접 첨부) |
| 모델 응답 | 연한 회색 배경 위에 회색 글자로 'RED'라고 적혀 있다. |
| 토큰 | 입력 1117 / 출력 21 / 합계 1138 |

이미지 내용을 인식해 한국어로 설명했습니다.

**참고:** 처음에는 Wikimedia 사과 이미지 URL을 썼는데, Google 쪽에서 해당 URL을 가져오지 못해 **400**이 났습니다. 그래서 이미지를 로컬에서 받아 **base64**로내도록 바꿨고, 그 후 성공했습니다. 실제 앱에서도 외부 URL보다 **업로드 파일 → base64** 방식이 더 안정적입니다.

---

## 3. 재실행 방법

```bash
npm run test-api
```

테스트 스크립트: `scripts/test-api.js`

---

## 4. 요약

| 구분 | 모델 | 결과 |
|------|------|------|
| 텍스트 | `nvidia/nemotron-3-super-120b-a12b:free` | 성공 |
| 이미지 | `google/gemini-3.1-flash-lite` | 성공 |

OpenRouter API 키와 `openRouterFetch` 설정은 두 모델 모두에서 정상입니다. `Report/02-...` 보고서로 남기길 원하시면 말씀해 주세요.

---

**User**

앞서 만든 OpenRouter API를 이용해서, 냉장고 사진에서 재료를 인식하고 레시피를 추천하는 웹 애플리케이션
을 만들고 싶어. 다음과 같이 3단계로 나누어서 PRD를 만들어 줘.
1단계는 이미지를 입력받고 google/gemma-3 -27b-it:free 모델을 사용해서 이미지를 인식해.
2단계는 1단계에서 얻은 정보와 deepseek/deepseek-chat-v3.1:free 모델을 사용해서 레시피를 생성해.
3단계는 사용자 프로필을 만들어서 레시피를 저장해.
각 단계를 PRD_step1.md, PRD_step2.md, PRD_step3.md로 나누어 저장해 줘


---

**Cursor**

기존 프로젝트 구조와 OpenRouter 모델 ID를 확인한 뒤 3단계 PRD를 작성합니다.


기존 OpenRouter 인프라와 연계해 3단계 PRD 문서를 작성합니다.


3단계 PRD를 프로젝트 루트에 저장해 두었습니다.

## 생성된 파일

| 파일 | 주제 | AI 모델 |
|------|------|---------|
| [PRD_step1.md](e:\DEV\Cursor_Practice\Refrigerator_04\PRD_step1.md) | 냉장고 사진 업로드 · 재료 인식 | `google/gemma-3-27b-it:free` |
| [PRD_step2.md](e:\DEV\Cursor_Practice\Refrigerator_04\PRD_step2.md) | 재료 기반 레시피 생성 | `deepseek/deepseek-chat-v3.1:free` |
| [PRD_step3.md](e:\DEV\Cursor_Practice\Refrigerator_04\PRD_step3.md) | 프로필 · 레시피 저장·조회 | (DB, AI 없음) |

## 각 PRD에 포함된 내용

**1단계** — 이미지 업로드 UX, `/api/ingredients/recognize`, base64 전송, JSON 스키마(`Ingredient`, `Step1Result`), 기존 `openRouterFetch` 연계, 테스트·리스크

**2단계** — 1단계 결과 수신, 생성 옵션(인분·스타일), `/api/recipes/generate`, `Recipe` 모델, 카드/상세 UI, 3단계 저장 연동

**3단계** — 프로필 CRUD, `SavedRecipe` 영속화, `/api/profiles`, `/api/recipes/saved`, MVP 인증(프로필 토큰), ERD·전체 아키텍처 다이어그램, 1~3단계 E2E DoD

단계 간 데이터 계약(`Step1Result` → `Recipe` → `SavedRecipe`)과 OpenRouter API 키는 **서버 전용**이라는 기존 보안 원칙을 반영했습니다.

1단계 구현부터 진행할지, PRD 수정이 필요한 부분이 있는지 알려주시면 됩니다.

---

**User**

현재까지 내용 @Report/01-openrouter-api-key-security.md 파일에 보고서 갱신해줘 

---

**Cursor**

프로젝트 현황을 확인한 뒤 보고서를 갱신합니다.


`Report/01-openrouter-api-key-security.md`를 **현재까지 진행 내용** 기준으로 갱신했습니다.

## 갱신 요약

**제목** — 「OpenRouter API 키 보안 설정」→ **「OpenRouter 연동 및 프로젝트 기반 구축」** (범위 확장)

**추가·수정된 섹션**
- **작업 개요 표** — 보안(A) · API 테스트(B) · PRD(C) · 웹앱 구현(D) 상태
- **3.6 PRD 문서** — `PRD_step1~3.md`, 단계별 모델·데이터 계약
- **§4 API 테스트 결과** — Nemotron(텍스트), Gemini Flash Lite(이미지), base64 전송 이슈
- **§5 프로젝트 구조** — PRD·`test-api.js` 반영
- **§6 환경 변수** — PRD에서 쓸 예정 변수 표
- **§9 검증 요약** — 체크리스트 형태
- **§10 후속 작업** — 완료/예정 분리
- **§11 관련 문서** — PRD 링크

파일명(`01-...`)은 그대로 두었고, 1단계 구현이 끝나면 `02-...md`로 이어가면 됩니다.

