# 📈 해외주식 양도소득세 & 손익통산 절세 계산기 (4호 위젯)

> **2026-12-21 · 4060 초심플 UI 개편**: 글씨를 크게(본문 18px·입력 52px·결론 30~40px), 입력은 꼭 필요한 2~3개만 남기고 원터치 프리셋·쉬운 말·한 줄 결론을 넣었습니다. 계산 로직(`calcAll` 등)과 config·iframe 높이 postMessage 계약은 그대로입니다.

「투자탐험가」(invest-join.tistory.com) 본문에 3줄 iframe으로 임베드하는 초소형 절세 위젯.
외부 API·외부 라이브러리·외부 폰트 요청 없이 **클라이언트 JS만으로 즉시(1회 평균 0.0015ms) 계산**합니다.

- 기준: **2026년 현행 소득세법(해외주식 양도소득세) · 2026-12-19 확인**
- 제작·검증일: 2026-12-19 · GitHub Pages 배포: 2026-12-19 (https://choinkue.github.io/us-stock-tax-widget/widget.html, HTTP 200 확인) · 티스토리/네이버 로그인 0회

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `widget.html` | 위젯 화면(마크업+CSS 내장). `config.js`→`widget.js` 순으로 로드 |
| `index.html` | `widget.html`과 동일한 내용의 진입점(배포 시 루트 URL용) |
| `widget.js` | 계산 핵심(`calcAll`) + 화면 렌더 + iframe 높이 `postMessage`. UMD라 Node에서도 `require` 가능 |
| `config.js` | **설정 파일** — 계산 가정(공제·세율·자동 수수료)과 연말 마감 안내, CTA·함께 읽기 링크를 여기서 교체 |
| `embed_snippet.html` | 티스토리 HTML 블록에 붙여넣을 **3줄** iframe 임베드 코드(높이 자동 조절 스크립트 포함) |
| `llms.txt` | GEO(AI 검색)용 요약 — 계산 규칙·예시·Q&A·관련 글·출처 |
| `test_widget.py` | 자동 검증(단위 테스트 + 브라우저 UI + 모바일 가로 넘침 + iframe + 외부 요청 0건 + 속도 + 정적 검사) |
| `test_report.txt` | 최종 테스트 실행 기록 (**192/192 PASS**) |
| `shots/` | 미리보기 스크린샷(320·360·390·720·760px, 임베드 하네스) |

> ✅ `embed_snippet.html`의 `src`는 GitHub Pages 배포 주소(`https://choinkue.github.io/us-stock-tax-widget/widget.html`)로 연결돼 있습니다(2026-12-19 공개 배포, HTTP 200 확인). 통째로 복사해 붙여넣으면 됩니다.

## 미리보기

- 최소 폭 320px: `shots/widget_320px.png`
- 모바일 360px: `shots/widget_360px.png`
- 모바일 390px: `shots/widget_390px.png`
- 데스크톱 3열(760px): `shots/widget_desktop_760px.png`
- 임베드 하네스(360px): `shots/embed_harness_360px.png`

로컬에서 바로 열어 보려면 `widget.html`을 브라우저로 열면 됩니다(서버·인터넷 불필요).

## 기능

- **입력(모바일 320px 반응형 카드 UI, 만원 단위)**
  - 올해 실현 양도차익 (기본 1,500) — 수익 난 종목 매도 합계
  - 올해 실현 양도손실 (기본 300) — 이미 손절한 종목 합계
  - 현재 평가손실 (기본 500) — 아직 안 판 물린 종목(손익통산 시뮬레이션용)
  - 필요경비·수수료 (기본 0) + **수수료 자동 입력 토글**(양도차익의 0.5%, 미국 온라인 매매수수료 왕복 약 0.5% 가정)
- **즉시 계산 결과**
  - 현재 기준: 실현 손익 → 기본공제 250만원 → 과세표준 → 소득세 20%·지방소득세 2% → **예상 양도소득세 22%** + 내년 5월 1일~31일 홈택스 신고 안내
  - **손익통산 시뮬레이션**: 평가손실 종목을 올해 안에 매도할 경우의 과세표준·세금·**절세액**·세금 0원 달성 여부(초과 손실 표시)
  - **세금 0원 플랜**: **세금 0원을 만들기 위해 필요한 추가 손절(차익 상계) 금액**, 평가손실 반영 후 남은 손절 금액, 손절 1만원당 절세 2,200원, **T+2 결제 기준 연말 매도 마감일**(2026년 미국장 12월 29일(화) 매도분 → 12월 31일(목) 결제)
- **config.js 분리**: 세율·공제·자동 수수료율·연말 마감일·CTA·함께 읽기 링크 전부 설정 파일에서 교체
- **투탐 라이브 링크**: CTA 1개 + 함께 읽기 3개 모두 `invest-join.tistory.com/sitemap.xml`에서 확인하고 HTTP 200 응답·`<title>` 일치를 확인한 글만 사용

### 기본값(차익 1,500 · 손실 300 · 평가손실 500 · 비용 0) 계산 결과

| 항목 | 값 |
| --- | ---: |
| 실현 손익 | 1,200만원 |
| 기본공제 | −250만원 |
| 과세표준 | 950만원 |
| 소득세 (20%) | 1,900,000원 |
| 지방소득세 (2%) | 190,000원 |
| **현재 예상 양도소득세** | **2,090,000원** |
| 평가손실 500만원 매도 후 과세표준 | 450만원 |
| 평가손실 매도 후 세금 | 990,000원 |
| **절세액** | **+1,100,000원** |
| **세금 0원까지 추가 손절** | **950만원** (평가손실 반영 후 450만원 남음) |

- 경계값: 차익 1,000 · 손실 300이면 과세표준 450만원·세금 990,000원 → 평가손실 **450만원** 매도 시 과세표준 0원·세금 0원(절세 990,000원), **449만원**이면 과세표준 1만원·세금 2,200원(절세 987,800원), **500만원**이면 초과 손실 50만원(환급 없음).
- 250만원 공제 이하(예: 차익 250만원)는 과세표준 0원·세금 0원.

## 티스토리 임베드 방법

1. `embed_snippet.html`의 `src`는 GitHub Pages 배포 주소(`https://choinkue.github.io/us-stock-tax-widget/widget.html`)로 연결돼 있습니다(2026-12-19 공개 배포, HTTP 200 확인). 파일 내용을 그대로 복사하면 됩니다.
2. 티스토리 글 편집기 **HTML 모드**에서 위젯을 넣을 위치에 통째로 붙여넣습니다(3줄, 5줄 이하).
3. 위젯이 렌더링 후 `postMessage({type:'us-stock-tax-widget:height', height})`로 자기 높이를 보내면, 스니펫이 iframe 높이를 그 값으로 맞춥니다(모바일·데스크톱·입력 변화 모두 재조절, 360px 기준 약 1,935px).

> 티스토리 로그인·본문 수정은 하지 않았습니다(로그인 0회). 기존 발행 글 수정은 발행 후 수정 금지 원칙에 따라 새 글/예약 글에만 넣거나, 조인규 측 승인 뒤 **다음 1회 로그인 묶음**에서 처리하세요.

## 배포 상태

- **GitHub Pages 배포 완료 (2026-12-19)** — 공개 저장소 https://github.com/choinkue/us-stock-tax-widget · Pages `main` / `(root)`(legacy, HTTPS 강제) · 상태 `built`
- 라이브: `https://choinkue.github.io/us-stock-tax-widget/widget.html` → **HTTP 200** · 진입점 `https://choinkue.github.io/us-stock-tax-widget/` → **HTTP 200** (`index.html` = `widget.html`과 동일 내용)
- 저장소에는 `widget.html`·`index.html`·`widget.js`·`config.js`·`embed_snippet.html`·`llms.txt`·`README.md` 7개 파일만 있으며 서빙 파일이 로컬과 바이트 동일함을 확인. `test_widget.py`·`test_report.txt`·`shots/`는 로컬 전용.
- `embed_snippet.html`의 `src`는 위 라이브 주소로 연결돼 있습니다. `gold-tax-widget`·`tax-saver-widget`과 별도 저장소라 충돌이 없습니다.

## 설정 (`config.js`) 교체 가이드

```js
window.US_STOCK_TAX_CONFIG = {
  defaults: { gainsManwon: 1500, lossesManwon: 300, evalLossManwon: 500, feesManwon: 0, autoFee: false },
  assumptions: { basicDeductionManwon: 250, taxRatePct: 22, incomeTaxPct: 20, localTaxPct: 2, autoFeePct: 0.5, settlingDays: 2 },
  filing: { windowText: "내년 5월 1일~31일", placeText: "홈택스 해외주식 양도소득세 확정신고" },
  yearEnd: { label: "2026년 연말", lastSellDate: "12월 29일(화)", settleDate: "12월 31일(목)", afterDeadlineDate: "12월 30일(수)", afterDeadlineSettle: "2027년 1월 4일(월)", holidayNote: "미국장 휴장일 12월 25일(금)·1월 1일(금) 반영" },
  cta: {
    enabled: true,
    title: "SCHD vs 한국판, 2026년 수익 13%p 차이",
    description: "…",
    buttonText: "해외 ETF 세금 비교 읽기",
    url: "https://invest-join.tistory.com/entry/schd-vs-korean-dividend-etf", // ← 교체 지점
    openInNewTab: true,
    sponsored: false,   // true면 제목 옆 '제휴 링크' 라벨 + sponsorNote 고지 표시
    sponsorNote: "이 링크에는 제휴 관계가 있으며, 이를 통해 일정 수수료를 받을 수 있습니다.",
    linksTitle: "함께 읽기",
    links: [ /* label·url 3개 */ ]
  }
};
```

- `cta.url`을 비우면 버튼이 비활성(링크 준비 중) 상태로 표시됩니다. `cta.enabled = false`면 CTA 박스와 함께 읽기 링크가 함께 숨습니다.
- 공정위 표시광고 기준상 제휴 링크에는 대가 관계 고지를 함께 두는 것이 안전합니다(`sponsored: true` → 자동 고지).
- `assumptions`의 수치를 바꾸면 계산·문구·하단 가정 박스에 모두 즉시 반영됩니다(예: 세율 변경, 공제 변경).
- `yearEnd`는 매년 연말에 그 해 미국장 휴장일 기준으로 갱신하세요(2026년은 12/25·1/1 휴장 → 12/29(화) 매도분이 12/31(목) 결제).

### 계산 가정과 출처 (2026-12-19 기준)

| 항목 | 기본값 | config 키 | 근거 |
| --- | --- | --- | --- |
| 양도소득 기본공제 | 연 250만원 | `basicDeductionManwon` | 소득세법 제103조 (부동산 등 다른 양도소득과 합산 1년 1회) |
| 양도소득세율 | 22% (소득세 20% + 지방세 2%) | `taxRatePct`·`incomeTaxPct`·`localTaxPct` | 소득세법 제104조(과세표준 3억원 이하 20%) + 지방세법(지방소득세 = 소득세의 10%). 3억원 초과분 27.5% 구간은 미반영 |
| 수수료 자동 입력 | 양도차익의 0.5% | `autoFeePct` | 미국 주식 온라인 매매수수료 왕복 약 0.5% 가정(편도 0.25% 수준). 실제 수수료·환전비용은 직접 입력 |
| 결제 기준 | T+2 영업일 | `settlingDays` | 미국 주식 매도 후 T+2 영업일 결제. 연말 마감은 `yearEnd`에 명시 |
| 2026 연말 매도 마감 | 12월 29일(화) → 12월 31일(목) 결제 | `yearEnd.lastSellDate` | T+2 영업일 역산. 12/25(금)·1/1(금) 미국장 휴장 → 12월 30일(수) 매도분은 2027년 1월 4일(월) 결제 |
| 신고 기한 | 내년 5월 1일~31일 | `filing.windowText` | 홈택스 해외주식 양도소득세 확정신고 |

**계산 순서**: 실현 손익 = 양도차익 − 양도손실 − 필요경비 → 과세표준 = max(0, 실현 손익 − 250만원) → 세금 = 과세표준 × 22% → 손익통산 후 과세표준 = max(0, 실현 손익 − 평가손실 − 250만원) → 절세액 = 현재 세금 − 손익통산 후 세금.

## 실제 확인한 투탐 라이브 링크 (2026-12-19)

`https://invest-join.tistory.com/sitemap.xml`에서 URL을 확인하고, 각 주소에 HTTP GET으로 **200 응답**과 표의 제목을 확인했습니다.

| 위치 | 제목 | URL |
| --- | --- | --- |
| CTA 버튼 | SCHD vs 한국판, 2026년 수익 13%p 차이 | https://invest-join.tistory.com/entry/schd-vs-korean-dividend-etf |
| 함께 읽기 1 | 커버드콜 ETF 분배율 18%, 왜 원금이 줄어드나 | https://invest-join.tistory.com/entry/coveredcall-etf-distribution-2026 |
| 함께 읽기 2 | 12월 배당락일 2026 — 배당받으려면 며칠까지 사야 할까 | https://invest-join.tistory.com/entry/december-ex-dividend-2026-etf-dates |
| 함께 읽기 3 | 연금저축 900만원, 148만원 되는 배분 | https://invest-join.tistory.com/entry/pension-savings-irp-900-dec31 |

## 검증 결과 (2026-12-19, `test_report.txt`)

```
RESULT: 192/192 PASS · ALL PASS
```

- **계산 단위 테스트 9개 시나리오(+세부 30여 단언)**: ① 기본값 ② 250만원 공제 이하 0원(차익=250만·손실>차익 포함) ③ 공제 초과 22% 정확성 ④ 손익통산 후 0원 경계값(450만=0원, 449만=세금 2,200원, 500만=초과 손실 50만) ⑤ 이미 0원일 때 시뮬레이션 ⑥ 0원·음수·빈 입력(NaN 없음) ⑦ 수수료 자동 0.5% ⑧ 가정값 주입 ⑨ 큰 금액(5억 차익, 22% 단일 세율)
- **브라우저 UI**: 기본값 표시, 입력 변경, 평가손실 0 대기, 세금 0원 상태, 직접 비용, 수수료 자동 토글(비활성·힌트·값 복원), CTA·함께 읽기 링크 3개(URL·라벨·새 창·noopener), CTA 비활성·제휴·숨김 모두 PASS
- **가로 넘침 0건**: 320·360·390·720px × (기본·자동수수료 ON·세금 0원·평가손실 0) 전부 `scrollWidth == viewport`, 넘친 요소 0개
- **iframe 임베드**: `embed_snippet.html` 3줄(5줄 이하). 하네스에서 iframe 높이가 위젯 내용 높이와 일치(2,018px = 2,018px), 입력 변경 후 재조절 확인
- **외부 요청 0건**: 로컬 `widget.html`·`config.js`·`widget.js` 3개 파일만 요청
- **속도**: `calcAll` 1회 평균 **0.0015ms**(2,000회 3.0ms), 입력→계산→화면 갱신 **0.80ms**
- **안정성**: 브라우저 콘솔·페이지 오류 0건, `config.js`가 로드되지 않아도 내장 기본값으로 계산(CTA 버튼 비활성·함께 읽기 숨김)
- **정적 검사**: `index.html` == `widget.html`, CTA·함께 읽기 URL 일치, `widget.html`에 외부 http(s) 요청 0건, `llms.txt`·`README.md` 존재

재실행: `python3 test_widget.py` (Playwright Chromium 사용. 스크립트가 `LD_LIBRARY_PATH`를 자동 설정)

## 한계와 주의

- 단순 계산용 추정치입니다. **과세표준 3억원 초과 구간(27.5%)**, 부동산 등 다른 양도소득과의 기본공제 합산, 금융소득종합과세, 손실 이월공제, 해외주식 외 파생상품·채권·가상자산, 매매 시점 환율 환산은 반영하지 않았습니다.
- 해외주식 양도소득세·T+2 결제 기준은 2026년 세법·시장 휴장일 기준이며, 제도·휴장일이 바뀌면 `config.js` 수정 후 `test_widget.py`를 다시 실행하세요.
- 투자·세무 자문이 아닙니다.

## 📌 투자탐험가 실측 DB·해설

- [해외거래소 출금 차단 47곳, 내 거래소는 몇 겹?](https://invest-join.tistory.com/entry/overseas-exchange-block-layers-2026)
- [SCHD vs 한국판, 2026년 수익 13%p 차이](https://invest-join.tistory.com/entry/schd-vs-korean-dividend-etf)
