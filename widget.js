/*
 * 「해외주식 양도소득세 & 손익통산 절세 계산기」 위젯 스크립트
 * - 외부 API·라이브러리 의존 없음. 모든 계산은 클라이언트에서 즉시(0ms) 수행.
 * - 계산 핵심(calcAll)은 Node/브라우저 어디서든 쓸 수 있게 UMD로 내보냅니다.
 * - 설정은 config.js(window.US_STOCK_TAX_CONFIG)에서 읽습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UsStockTaxWidget = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* config.js를 못 읽었을 때 쓰는 안전한 기본값 (config.js와 같은 값 유지) */
  var FALLBACK_ASSUMPTIONS = {
    basicDeductionManwon: 250,
    taxRatePct: 22,
    incomeTaxPct: 20,
    localTaxPct: 2,
    autoFeePct: 0.5,
    settlingDays: 2
  };

  var FALLBACK_DEFAULTS = {
    gainsManwon: 1500,
    lossesManwon: 300,
    evalLossManwon: 500,
    feesManwon: 0,
    autoFee: false
  };

  var FALLBACK_FILING = {
    windowText: '내년 5월 1일~31일',
    placeText: '홈택스 해외주식 양도소득세 확정신고'
  };

  var FALLBACK_YEAREND = {
    label: '2026년 연말',
    lastSellDate: '12월 29일(화)',
    settleDate: '12월 31일(목)',
    afterDeadlineDate: '12월 30일(수)',
    afterDeadlineSettle: '2027년 1월 4일(월)',
    holidayNote: '미국장 휴장일 12월 25일(금)·1월 1일(금) 반영'
  };

  var FALLBACK_CTA = {
    enabled: true,
    eyebrow: '다음 단계',
    title: 'SCHD vs 한국판, 2026년 수익 13%p 차이',
    description: '',
    buttonText: '관련 글 읽기',
    url: '',
    openInNewTab: true,
    sponsored: false,
    sponsorNote: '',
    linksTitle: '함께 읽기',
    links: []
  };

  /* ---------- 유틸 ---------- */

  function isNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function clampNum(v, fallback, min, max) {
    var n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v);
    if (!isFinite(n)) n = fallback;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  function mergeNums(base, extra) {
    var out = {}, k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    }
    if (extra && typeof extra === 'object') {
      for (k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k) && isNum(extra[k])) out[k] = extra[k];
      }
    }
    return out;
  }

  function mergeDefaults(base, extra) {
    var out = {}, k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    }
    if (extra && typeof extra === 'object') {
      for (k in extra) {
        if (!Object.prototype.hasOwnProperty.call(extra, k)) continue;
        if (k === 'autoFee') out[k] = !!extra[k];
        else if (isNum(extra[k])) out[k] = extra[k];
        else if (typeof extra[k] === 'string' && extra[k].trim() !== '' && isFinite(Number(extra[k]))) out[k] = Number(extra[k]);
      }
    }
    return out;
  }

  function mergeStrings(base, extra) {
    var out = {}, k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    }
    if (extra && typeof extra === 'object') {
      for (k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k) && typeof extra[k] === 'string' && extra[k] !== '') out[k] = extra[k];
      }
    }
    return out;
  }

  /* ---------- 계산 핵심 ---------- */

  /**
   * @param {Object} input  { gainsManwon, lossesManwon, evalLossManwon, feesManwon, autoFee }
   *   - gainsManwon: 올해 실현 양도차익(만원, 수익 난 종목 매도 합계)
   *   - lossesManwon: 올해 실현 양도손실(만원, 이미 손절한 종목 합계)
   *   - evalLossManwon: 현재 평가손실(만원, 아직 안 판 물린 종목 — 손익통산 시뮬레이션용)
   *   - feesManwon: 필요경비·수수료(만원)
   *   - autoFee: true면 필요경비를 양도차익의 autoFeePct%로 자동 추정
   * @param {Object} assumptions config.js의 assumptions
   */
  function calcAll(input, assumptions) {
    var A = mergeNums(FALLBACK_ASSUMPTIONS, assumptions);
    input = input || {};

    var G = clampNum(input.gainsManwon, FALLBACK_DEFAULTS.gainsManwon, 0, 100000000);
    var L = clampNum(input.lossesManwon, FALLBACK_DEFAULTS.lossesManwon, 0, 100000000);
    var E = clampNum(input.evalLossManwon, FALLBACK_DEFAULTS.evalLossManwon, 0, 100000000);
    var F = clampNum(input.feesManwon, FALLBACK_DEFAULTS.feesManwon, 0, 100000000);
    var autoFee = !!input.autoFee;

    var deductionWon = Math.round(A.basicDeductionManwon * 10000);
    var gainWon = Math.round(G * 10000);
    var lossWon = Math.round(L * 10000);
    var evalLossWon = Math.round(E * 10000);
    var feesWon = autoFee ? Math.round(gainWon * A.autoFeePct / 100) : Math.round(F * 10000);

    /* ① 현재 기준: 과세표준 = max(0, (양도차익 − 양도손실 − 필요경비) − 250만원 기본공제) */
    var netGainWon = gainWon - lossWon - feesWon;
    var baseWon = Math.max(0, netGainWon - deductionWon);
    var taxWon = Math.round(baseWon * A.taxRatePct / 100);
    var totalRate = A.taxRatePct !== 0 ? A.taxRatePct : 1;
    var incomeTaxWon = Math.round(taxWon * (A.incomeTaxPct / totalRate));
    var localTaxWon = taxWon - incomeTaxWon;
    var alreadyZero = (taxWon === 0);

    /* ② 손익통산 시뮬레이션: 평가손실 종목을 올해 안에 매도해 실현손실로 반영 */
    var simNetGainWon = gainWon - lossWon - evalLossWon - feesWon;
    var simBaseWon = Math.max(0, simNetGainWon - deductionWon);
    var simTaxWon = Math.round(simBaseWon * A.taxRatePct / 100);
    var savingsWon = taxWon - simTaxWon;
    var reachesZero = (simTaxWon === 0);
    var excessLossWon = Math.max(0, evalLossWon - baseWon); // 세금 0원 초과분(환급 없음)

    /* ③ 세금 0원 플랜: 추가로 실현해야 할 손절(차익 상계) 금액 = 현재 과세표준 */
    var additionalLossToZeroWon = baseWon;
    var remainingToZeroWon = simBaseWon;
    var savingsPerManwonWon = Math.round(10000 * A.taxRatePct / 100);

    return {
      input: {
        gainsManwon: G,
        lossesManwon: L,
        evalLossManwon: E,
        feesManwon: F,
        feesWon: feesWon,
        feesEffectiveManwon: feesWon / 10000,
        autoFee: autoFee
      },
      assumptions: A,
      current: {
        deductionWon: deductionWon,
        netGainWon: netGainWon,
        taxableBaseWon: baseWon,
        taxableBaseManwon: baseWon / 10000,
        incomeTaxWon: incomeTaxWon,
        localTaxWon: localTaxWon,
        taxWon: taxWon,
        alreadyZero: alreadyZero
      },
      simulation: {
        netGainWon: simNetGainWon,
        taxableBaseWon: simBaseWon,
        taxableBaseManwon: simBaseWon / 10000,
        taxWon: simTaxWon,
        savingsWon: savingsWon,
        reachesZero: reachesZero,
        excessLossWon: excessLossWon
      },
      plan: {
        additionalLossToZeroWon: additionalLossToZeroWon,
        additionalLossToZeroManwon: additionalLossToZeroWon / 10000,
        remainingToZeroWon: remainingToZeroWon,
        remainingToZeroManwon: remainingToZeroWon / 10000,
        savingsPerManwonWon: savingsPerManwonWon
      }
    };
  }

  /* ---------- 화면 렌더링 ---------- */

  function fmtWon(v) {
    var n = Math.round(v);
    if (n === 0) n = 0;
    return n.toLocaleString('ko-KR') + '원';
  }

  function fmtSignedWon(v) {
    var n = Math.round(v);
    if (n === 0) return '0원';
    var sign = n > 0 ? '+' : '-';
    return sign + Math.abs(n).toLocaleString('ko-KR') + '원';
  }

  function fmtManwon(won) {
    var m = won / 10000;
    var rounded = Math.round(m * 10) / 10;
    if (rounded === 0) rounded = 0;
    var text = rounded.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
    if (rounded < 0) text = '-' + Math.abs(rounded).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
    return text + '만원';
  }

  function fmtNum(v) {
    var n = Math.round(v * 100) / 100;
    return n.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
  }

  function getConfig() {
    var cfg = (typeof window !== 'undefined' && window.US_STOCK_TAX_CONFIG) ? window.US_STOCK_TAX_CONFIG : {};
    return {
      version: cfg.version || '2026-12-19',
      asOf: cfg.asOf || '2026년 현행 세법 기준',
      defaults: mergeDefaults(FALLBACK_DEFAULTS, cfg.defaults),
      assumptions: mergeNums(FALLBACK_ASSUMPTIONS, cfg.assumptions),
      filing: mergeStrings(FALLBACK_FILING, cfg.filing),
      yearEnd: mergeStrings(FALLBACK_YEAREND, cfg.yearEnd),
      cta: (function () {
        var c = cfg.cta || {};
        var out = {};
        for (var k in FALLBACK_CTA) {
          if (Object.prototype.hasOwnProperty.call(FALLBACK_CTA, k)) {
            out[k] = (c[k] !== undefined) ? c[k] : FALLBACK_CTA[k];
          }
        }
        if (!(out.links instanceof Array)) out.links = [];
        return out;
      })()
    };
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setBadge(id, text, className) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = className;
  }

  function t2Text(yearEnd) {
    return '미국 주식은 매도 후 T+2 영업일 결제 기준입니다. ' + yearEnd.label + '은 ' +
      yearEnd.lastSellDate + ' 매도분(' + yearEnd.settleDate + ' 결제)까지 올해 양도분에 들어가고, ' +
      yearEnd.afterDeadlineDate + ' 매도분은 ' + yearEnd.afterDeadlineSettle + ' 결제돼 내년 양도분으로 넘어갑니다(' +
      yearEnd.holidayNote + '). 증권사·거래 시장 휴장일을 꼭 확인하세요.';
  }

  function renderSummary(res) {
    var cur = res.current, sim = res.simulation, plan = res.plan, inp = res.input;
    var A = res.assumptions;

    setText('ustw-now-tax', fmtWon(cur.taxWon));
    setText('ustw-now-sub', cur.alreadyZero
      ? '과세표준 0만원 · ' + fmtNum(A.basicDeductionManwon) + '만원 공제 이내'
      : '과세표준 ' + fmtManwon(cur.taxableBaseWon) + ' · 소득세 ' + fmtNum(A.incomeTaxPct) + '% + 지방세 ' + fmtNum(A.localTaxPct) + '%');

    setText('ustw-save-value', sim.savingsWon > 0 ? fmtSignedWon(sim.savingsWon) : '0원');
    if (inp.evalLossManwon <= 0) {
      setText('ustw-save-sub', '현재 평가손실을 입력하면 계산');
    } else if (cur.alreadyZero) {
      setText('ustw-save-sub', '이미 세금 0원 · 줄일 세금 없음');
    } else {
      setText('ustw-save-sub', '세금 ' + fmtWon(cur.taxWon) + ' → ' + fmtWon(sim.taxWon));
    }

    if (cur.alreadyZero) {
      setText('ustw-zero-value', '이미 0원');
      setText('ustw-zero-sub', '추가 손절 불필요');
    } else {
      setText('ustw-zero-value', fmtManwon(plan.additionalLossToZeroWon));
      setText('ustw-zero-sub', '차익 상계용 · 평가손실 반영 후 ' + fmtManwon(plan.remainingToZeroWon) + ' 남음');
    }
  }

  function renderCards(res, cfg) {
    var cur = res.current, sim = res.simulation, plan = res.plan, inp = res.input;
    var A = res.assumptions;

    /* ① 현재 기준 */
    setText('ustw-cur-net', fmtManwon(cur.netGainWon));
    setText('ustw-cur-deduction', '-' + fmtManwon(cur.deductionWon));
    setText('ustw-cur-base', fmtManwon(cur.taxableBaseWon));
    setText('ustw-cur-income', fmtWon(cur.incomeTaxWon));
    setText('ustw-cur-local', fmtWon(cur.localTaxWon));
    setText('ustw-cur-total', fmtWon(cur.taxWon));
    setBadge('ustw-cur-badge', cur.alreadyZero ? '세금 0원' : fmtNum(A.taxRatePct) + '% 과세',
      'ustw-badge' + (cur.alreadyZero ? ' is-zero' : ''));

    var curDetail = '과세표준 = 양도차익 − 양도손실 − 필요경비 − 기본공제 ' + fmtNum(A.basicDeductionManwon) +
      '만원. 신고·납부 기한: ' + cfg.filing.windowText + ' (' + cfg.filing.placeText + ').';
    if (cur.alreadyZero) {
      curDetail = (cur.netGainWon > 0
        ? '실현 손익이 기본공제 ' + fmtNum(A.basicDeductionManwon) + '만원 이하라 과세표준 0원 — 낼 세금이 없습니다. '
        : '양도손실·필요경비가 양도차익보다 커서 과세표준 0원 — 낼 세금이 없습니다. ') + curDetail;
    }
    setText('ustw-cur-detail', curDetail);

    /* ② 손익통산 시뮬레이션 */
    setText('ustw-sim-base', fmtManwon(sim.taxableBaseWon));
    setText('ustw-sim-tax', fmtWon(sim.taxWon));
    setText('ustw-sim-save', sim.savingsWon > 0 ? fmtSignedWon(sim.savingsWon) : '0원');

    var zeroReachText;
    if (inp.evalLossManwon <= 0) zeroReachText = '-';
    else if (sim.reachesZero) zeroReachText = sim.excessLossWon > 0
      ? '달성 (초과 손실 ' + fmtManwon(sim.excessLossWon) + ')'
      : '달성';
    else zeroReachText = '미달 (' + fmtManwon(sim.taxableBaseWon) + ' 남음)';
    setText('ustw-sim-remaining', zeroReachText);

    if (inp.evalLossManwon <= 0) {
      setBadge('ustw-sim-badge', '대기', 'ustw-badge');
    } else if (sim.savingsWon > 0) {
      setBadge('ustw-sim-badge', '-' + fmtWon(sim.savingsWon), 'ustw-badge is-save');
    } else {
      setBadge('ustw-sim-badge', '변화 없음', 'ustw-badge');
    }

    var simDetail;
    if (inp.evalLossManwon <= 0) {
      simDetail = '현재 평가손실(아직 안 판 물린 종목)을 입력하면, 연말 전에 그 종목을 매도해 손익통산했을 때 줄어드는 세금을 바로 보여줍니다.';
    } else if (cur.alreadyZero) {
      simDetail = '이미 과세표준이 0만원이라 평가손실을 매도해도 줄일 세금이 없습니다. 손실만 확정되므로 매도는 신중하세요.';
    } else if (sim.reachesZero && sim.excessLossWon > 0) {
      simDetail = '평가손실 ' + fmtManwon(inp.evalLossManwon * 10000) + '을 모두 매도하면 세금 0원이 됩니다. 세금을 0원으로 만드는 데 필요한 ' +
        fmtManwon(plan.additionalLossToZeroWon) + '을 넘는 ' + fmtManwon(sim.excessLossWon) + '은 환급되지 않습니다.';
    } else if (sim.reachesZero) {
      simDetail = '평가손실 ' + fmtManwon(inp.evalLossManwon * 10000) + '을 연말 전에 매도하면 과세표준이 0만원이 되어 세금이 ' +
        fmtWon(sim.savingsWon) + ' 줄고 0원이 됩니다.';
    } else {
      simDetail = '평가손실 ' + fmtManwon(inp.evalLossManwon * 10000) + '을 연말 전에 매도해 손익통산하면 과세표준이 ' +
        fmtManwon(cur.taxableBaseWon - sim.taxableBaseWon) + ' 줄어 세금이 ' + fmtWon(sim.savingsWon) + ' 줄어듭니다.';
    }
    simDetail += ' 같은 해 실현된 해외주식 차익과만 통산됩니다.';
    setText('ustw-sim-detail', simDetail);

    /* ③ 세금 0원 플랜 */
    setText('ustw-zero-loss', cur.alreadyZero ? '불필요' : fmtManwon(plan.additionalLossToZeroWon));
    setText('ustw-zero-remaining', cur.alreadyZero ? '0만원' : fmtManwon(plan.remainingToZeroWon));
    setText('ustw-zero-per', fmtWon(plan.savingsPerManwonWon));
    setText('ustw-zero-deadline', cfg.yearEnd.lastSellDate);
    setBadge('ustw-zero-badge', cur.alreadyZero ? '이미 0원' : 'T+' + fmtNum(A.settlingDays) + ' 결제',
      'ustw-badge ' + (cur.alreadyZero ? 'is-zero' : 'is-warn'));

    var zeroDetail = (cur.alreadyZero ? '현재는 과세표준 0만원이라 추가 손절이 필요 없습니다. ' : '') + t2Text(cfg.yearEnd);
    setText('ustw-zero-detail', zeroDetail);
  }

  function updateFeeField(res) {
    var feeInput = document.getElementById('ustw-fees');
    var hint = document.getElementById('ustw-fees-hint');
    if (feeInput) feeInput.disabled = !!res.input.autoFee;
    if (hint) {
      if (res.input.autoFee) {
        hint.textContent = '자동 계산 중: ' + fmtManwon(res.input.feesWon) + ' (양도차익의 ' + fmtNum(res.assumptions.autoFeePct) + '%)';
      } else {
        hint.textContent = '필요경비 없으면 0 그대로';
      }
    }
  }

  function renderNotes(cfg) {
    var A = cfg.assumptions;
    var y = cfg.yearEnd;
    var el = document.getElementById('ustw-notes');
    if (!el) return;
    el.innerHTML =
      '<p><b>과세 공식</b> 과세표준 = max(0, 양도차익 − 양도손실 − 필요경비 − 기본공제 ' +
      fmtNum(A.basicDeductionManwon) + '만원) · 세금 = 과세표준 × ' + fmtNum(A.taxRatePct) +
      '%(소득세 ' + fmtNum(A.incomeTaxPct) + '% + 지방소득세 ' + fmtNum(A.localTaxPct) + '%).</p>' +
      '<p><b>손익통산</b> 같은 해 실현한 해외주식 차익과 손실은 서로 통산됩니다. 아직 안 판 평가손실은 팔아서 실현해야 통산 대상이 됩니다.</p>' +
      '<p><b>T+' + fmtNum(A.settlingDays) + ' 결제</b> 미국 주식은 매도 후 T+' + fmtNum(A.settlingDays) + ' 영업일 결제 기준 — ' +
      y.label + ' 마감은 ' + y.lastSellDate + ' 매도분(' + y.settleDate + ' 결제)까지. ' + y.holidayNote + '.</p>' +
      '<p><b>수수료 자동</b> 양도차익의 ' + fmtNum(A.autoFeePct) + '% 가정(미국 온라인 매매수수료 왕복 약 ' + fmtNum(A.autoFeePct) +
      '%). 실제 증권사 수수료·환전비용이 있으면 끄고 직접 입력하세요.</p>' +
      '<p><b>가정·한계</b> 기본공제 ' + fmtNum(A.basicDeductionManwon) + '만원은 부동산 등 다른 양도소득과 합산해 연 1회 적용됩니다. 과세표준 3억원 초과 구간(27.5%), 금융소득종합과세, 손실 이월공제, 해외주식 외 파생상품은 반영하지 않았습니다. ' +
      cfg.asOf + ' · 투자·세무 자문이 아닙니다.</p>';
  }

  function renderCta(cfg) {
    var box = document.getElementById('ustw-cta');
    if (!box) return;
    var c = cfg.cta;
    if (c.enabled === false) {
      box.hidden = true;
      return;
    }
    box.hidden = false;

    setText('ustw-cta-eyebrow', c.eyebrow || '');
    setText('ustw-cta-title-text', c.title || '');
    setText('ustw-cta-desc', c.description || '');

    var btn = document.getElementById('ustw-cta-btn');
    if (btn) {
      var url = String(c.url || '').trim();
      btn.textContent = c.buttonText || '보기';
      if (url && url !== '#') {
        btn.href = url;
        if (c.openInNewTab !== false) btn.target = '_blank'; else btn.removeAttribute('target');
        btn.rel = 'noopener noreferrer' + (c.sponsored ? ' sponsored' : '');
        btn.classList.remove('is-disabled');
        btn.removeAttribute('aria-disabled');
      } else {
        btn.removeAttribute('href');
        btn.removeAttribute('target');
        btn.setAttribute('aria-disabled', 'true');
        btn.classList.add('is-disabled');
      }
    }

    var sp = document.getElementById('ustw-cta-sponsored');
    if (sp) sp.hidden = !c.sponsored;

    var note = document.getElementById('ustw-cta-note');
    if (note) {
      if (c.sponsored && c.sponsorNote) {
        note.hidden = false;
        note.textContent = c.sponsorNote;
      } else {
        note.hidden = true;
        note.textContent = '';
      }
    }
  }

  function renderLinks(cfg) {
    var wrap = document.getElementById('ustw-rel');
    var list = document.getElementById('ustw-rel-list');
    if (!wrap || !list) return;
    var links = (cfg.cta.enabled === false) ? [] : (cfg.cta.links || []);
    list.innerHTML = '';
    if (!links.length) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    setText('ustw-rel-title', cfg.cta.linksTitle || '함께 읽기');
    for (var i = 0; i < links.length; i++) {
      var item = links[i];
      if (!item || !item.url) continue;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = item.label || item.url;
      li.appendChild(a);
      list.appendChild(li);
    }
    if (!list.children.length) wrap.hidden = true;
  }

  /* ---------- iframe 높이 자동 조절(postMessage) ---------- */

  function postHeight() {
    if (typeof window === 'undefined' || !window.parent || window.parent === window) return;
    try {
      var h = Math.ceil(document.documentElement.scrollHeight);
      if (document.body && document.body.scrollHeight > h) h = Math.ceil(document.body.scrollHeight);
      window.parent.postMessage({ type: 'us-stock-tax-widget:height', height: h }, '*');
    } catch (e) { /* ignore */ }
  }

  /* ---------- DOM 초기화 ---------- */

  var state = { cfg: null, lastResult: null, bound: false };

  function readInputs() {
    var gainsEl = document.getElementById('ustw-gains');
    var lossesEl = document.getElementById('ustw-losses');
    var evalEl = document.getElementById('ustw-evalloss');
    var feesEl = document.getElementById('ustw-fees');
    var autoEl = document.getElementById('ustw-autofee');
    var num = function (el) { return el && el.value !== '' ? el.value : 0; };
    return {
      gainsManwon: num(gainsEl),
      lossesManwon: num(lossesEl),
      evalLossManwon: num(evalEl),
      feesManwon: num(feesEl),
      autoFee: !!(autoEl && autoEl.checked)
    };
  }

  function render() {
    // 매 렌더마다 config.js 값을 다시 읽어, 런타임 설정 변경(CTA 교체 등)도 바로 반영
    state.cfg = getConfig();
    var res = calcAll(readInputs(), state.cfg.assumptions);
    state.lastResult = res;
    updateFeeField(res);
    renderSummary(res);
    renderCards(res, state.cfg);
    renderNotes(state.cfg);
    renderCta(state.cfg);
    renderLinks(state.cfg);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(postHeight);
    else postHeight();
    return res;
  }

  function applyDefaults() {
    var d = state.cfg.defaults;
    var map = {
      'ustw-gains': d.gainsManwon,
      'ustw-losses': d.lossesManwon,
      'ustw-evalloss': d.evalLossManwon,
      'ustw-fees': d.feesManwon
    };
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        var el = document.getElementById(id);
        if (el) el.value = map[id];
      }
    }
    var autoEl = document.getElementById('ustw-autofee');
    if (autoEl) autoEl.checked = !!d.autoFee;
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    var ids = ['ustw-gains', 'ustw-losses', 'ustw-evalloss', 'ustw-fees'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.addEventListener('input', render);
        el.addEventListener('change', render);
      }
    }
    var autoEl = document.getElementById('ustw-autofee');
    if (autoEl) {
      autoEl.addEventListener('change', render);
      autoEl.addEventListener('input', render);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', postHeight);
      window.addEventListener('load', postHeight);
    }
    if (typeof ResizeObserver === 'function') {
      try {
        var root = document.getElementById('ustw-root') || document.body;
        var ro = new ResizeObserver(function () { postHeight(); });
        ro.observe(root);
      } catch (e) { /* ignore */ }
    }
  }

  function init() {
    if (typeof document === 'undefined') return null;
    state.cfg = getConfig();
    if (!document.getElementById('ustw-root')) return null;
    applyDefaults();
    bind();
    return render();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  return {
    calcAll: calcAll,
    init: init,
    render: render,
    getLastResult: function () { return state.lastResult; },
    FALLBACK_ASSUMPTIONS: FALLBACK_ASSUMPTIONS,
    FALLBACK_DEFAULTS: FALLBACK_DEFAULTS
  };
});
