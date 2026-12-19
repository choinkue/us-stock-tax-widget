/*
 * 「해외주식 양도소득세 & 손익통산 절세 계산기」 설정 파일
 * ---------------------------------------------------------------
 * 계산 가정(공제·세율·자동 수수료)과 결과 하단 CTA(관련 글 링크)를 이 파일 하나에서 바꿉니다.
 * 기준: 2026년 현행 소득세법(해외주식 양도소득세) · 2026-12-19 확인
 */
window.US_STOCK_TAX_CONFIG = {
  version: "2026-12-19",
  asOf: "2026년 현행 세법 기준 · 2026-12-19 확인",

  /* 초기 입력값 (금액 단위: 만원) */
  defaults: {
    gainsManwon: 1500,      // 올해 실현 양도차익 — 수익 난 종목 매도 합계
    lossesManwon: 300,      // 올해 실현 양도손실 — 이미 손절한 종목 합계
    evalLossManwon: 500,    // 현재 평가손실 — 아직 안 판 물린 종목(손익통산 시뮬레이션용)
    feesManwon: 0,          // 필요경비·수수료 (기본 0)
    autoFee: false          // 수수료 자동 입력(양도차익의 autoFeePct%) 토글
  },

  /* 계산 가정 — 수치를 바꾸면 계산기 전체에 즉시 반영됩니다 */
  assumptions: {
    basicDeductionManwon: 250,  // 양도소득 기본공제 연 250만원
    taxRatePct: 22,              // 양도소득세 22% (소득세 20% + 지방소득세 2%)
    incomeTaxPct: 20,            // 위 22% 중 소득세 몫
    localTaxPct: 2,              // 위 22% 중 지방소득세 몫
    autoFeePct: 0.5,             // 수수료 자동 입력: 양도차익의 0.5% (미국 온라인 매매수수료 왕복 약 0.5% 가정)
    settlingDays: 2              // 결제 T+2 영업일
  },

  /* 신고 기한 문구 */
  filing: {
    windowText: "내년 5월 1일~31일",
    placeText: "홈택스 해외주식 양도소득세 확정신고"
  },

  /* 연말 매도 마감(T+2 결제) 안내 — 매년 연말에 갱신 */
  yearEnd: {
    label: "2026년 연말",
    lastSellDate: "12월 29일(화)",
    settleDate: "12월 31일(목)",
    afterDeadlineDate: "12월 30일(수)",
    afterDeadlineSettle: "2027년 1월 4일(월)",
    holidayNote: "미국장 휴장일 12월 25일(금)·1월 1일(금) 반영"
  },

  /* 결과 하단 전환 CTA 박스 — 관련 글로 언제든 교체 */
  cta: {
    enabled: true,
    eyebrow: "다음 단계",
    title: "SCHD vs 한국판, 2026년 수익 13%p 차이",
    description: "같은 지수를 따라가도 해외 직접 투자와 국내 상장 ETF는 세금·환율 처리가 다릅니다. 2026년 성적표와 세금 차이를 정리했습니다.",
    buttonText: "해외 ETF 세금 비교 읽기",
    // 비워 두면 버튼이 비활성(링크 준비 중)으로 표시됩니다.
    // 2026-12-19 invest-join.tistory.com/sitemap.xml에서 확인하고 HTTP 200을 확인한 글.
    url: "https://invest-join.tistory.com/entry/schd-vs-korean-dividend-etf",
    openInNewTab: true,
    sponsored: false, // true로 바꾸면 '제휴 링크' 라벨과 고지 문구가 붙습니다
    sponsorNote: "이 링크에는 제휴 관계가 있으며, 이를 통해 일정 수수료를 받을 수 있습니다.",

    /* CTA 아래 '함께 읽기' 링크 — 모두 2026-12-19 sitemap 확인 + HTTP 200 확인 */
    linksTitle: "함께 읽기",
    links: [
      { label: "커버드콜 ETF 분배율 18%, 왜 원금이 줄어드나", url: "https://invest-join.tistory.com/entry/coveredcall-etf-distribution-2026" },
      { label: "12월 배당락일 2026 — 배당받으려면 며칠까지 사야 할까", url: "https://invest-join.tistory.com/entry/december-ex-dividend-2026-etf-dates" },
      { label: "연금저축 900만원, 148만원 되는 배분", url: "https://invest-join.tistory.com/entry/pension-savings-irp-900-dec31" }
    ]
  }
};
