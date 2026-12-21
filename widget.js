/*
 * 「해외주식 세금 계산기」 위젯 스크립트 — 4060 초심플 UI (2026-12-21 개편)
 * - 외부 API·라이브러리 의존 없음. 모든 계산은 클라이언트에서 즉시(0ms) 수행.
 * - 계산 핵심(calcAll)은 원래 로직 그대로 유지하고 화면만 쉽고 크게 바꿨습니다.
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
    title: 'SCHD vs 한국판, 2026년 수익 13%p 차이',
    description: '같은 지수를 따라가도 세금·환율 처리가 달라요.',
    url: 'https://invest-join.tistory.com/entry/schd-vs-korean-dividend-etf',
    openInNewTab: true,
    linksTitle: '함께 읽기',
    links: []
  };

  var POST_MESSAGE_TYPE = 'us-stock-tax-widget:height';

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

  /* ---------- 계산 핵심 (원래 로직 그대로) ---------- */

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

    var netGainWon = gainWon - lossWon - feesWon;
    var baseWon = Math.max(0, netGainWon - deductionWon);
    var taxWon = Math.round(baseWon * A.taxRatePct / 100);
    var totalRate = A.taxRatePct !== 0 ? A.taxRatePct : 1;
    var incomeTaxWon = Math.round(taxWon * (A.incomeTaxPct / totalRate));
    var localTaxWon = taxWon - incomeTaxWon;
    var alreadyZero = (taxWon === 0);

    var simNetGainWon = gainWon - lossWon - evalLossWon - feesWon;
    var simBaseWon = Math.max(0, simNetGainWon - deductionWon);
    var simTaxWon = Math.round(simBaseWon * A.taxRatePct / 100);
    var savingsWon = taxWon - simTaxWon;
    var reachesZero = (simTaxWon === 0);
    var excessLossWon = Math.max(0, evalLossWon - baseWon);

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

  /* ---------- 표시 도구 ---------- */

  function fmtWon(v) {
    var n = Math.round(v);
    if (n === 0) n = 0;
    return n.toLocaleString('ko-KR') + '원';
  }

  function fmtManwon(won) {
    var m = won / 10000;
    var rounded = Math.round(m * 10) / 10;
    if (rounded === 0) rounded = 0;
    return rounded.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '만원';
  }

  function fmtShort(won) {
    var n = Math.round(won);
    if (n === 0) return '0원';
    if (n >= 100000000) {
      var eok = Math.round(n / 1000000) / 100;
      return eok.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억원';
    }
    if (n >= 100000) {
      var man = Math.round(n / 10000);
      return man.toLocaleString('ko-KR') + '만원';
    }
    return fmtWon(n);
  }

  function fmtShortWon(won) {
    var n = Math.round(won);
    if (n >= 100000000) return fmtShort(n);
    if (n >= 10000) {
      var m = Math.round(n / 1000) / 10;
      return m.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '만원';
    }
    return fmtWon(n);
  }

  function getConfig() {
    var cfg = (typeof window !== 'undefined' && window.US_STOCK_TAX_CONFIG) ? window.US_STOCK_TAX_CONFIG : {};
    return {
      version: cfg.version || '2026-12-19',
      defaults: mergeNums(FALLBACK_DEFAULTS, cfg.defaults),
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

  /* ---------- 화면 렌더링 ---------- */

  function paint(res, cfg) {
    var cur = res.current, sim = res.simulation, plan = res.plan, inp = res.input;
    var A = res.assumptions;

    setText('ustw-tax', fmtWon(cur.taxWon));

    var lineEl = document.getElementById('ustw-line');
    if (lineEl) {
      if (cur.alreadyZero) {
        lineEl.textContent = '낼 세금이 없어요. 번 돈에서 손실을 빼고 250만원을 더 공제했어요.';
      } else {
        lineEl.textContent = '번 돈에서 손실과 250만원 공제를 뺀 금액의 ' + A.taxRatePct + '%예요.';
      }
    }

    setText('ustw-r-gain', fmtManwon(res.input.gainsManwon * 10000));
    setText('ustw-r-loss', '-' + fmtManwon(res.input.lossesManwon * 10000));
    setText('ustw-r-ded', '-' + fmtManwon(cur.deductionWon));
    setText('ustw-r-base', fmtManwon(cur.taxableBaseWon));

    /* 물린 종목을 팔면 아끼는 세금 */
    if (inp.evalLossManwon <= 0) {
      setText('ustw-save', '0원');
      setText('ustw-save-sub', '안 판 물린 종목이 없어요');
    } else if (cur.alreadyZero) {
      setText('ustw-save', '0원');
      setText('ustw-save-sub', '이미 낼 세금이 0원이에요');
    } else {
      setText('ustw-save', sim.savingsWon > 0 ? fmtShortWon(sim.savingsWon) : '0원');
      setText('ustw-save-sub', '세금 ' + fmtShort(cur.taxWon) + ' → ' + fmtShort(sim.taxWon));
    }

    /* 세금 0원까지 필요한 손실 */
    if (cur.alreadyZero) {
      setText('ustw-zero', '이미 0원');
      setText('ustw-zero-sub', '더 팔 필요 없어요');
    } else if (inp.evalLossManwon <= 0) {
      setText('ustw-zero', fmtManwon(plan.additionalLossToZeroWon));
      setText('ustw-zero-sub', '추가로 팔아야 할 손실');
    } else if (plan.remainingToZeroWon <= 0) {
      setText('ustw-zero', '다 채웠어요');
      setText('ustw-zero-sub', '물린 종목을 팔면 세금 0원');
    } else {
      setText('ustw-zero', fmtManwon(plan.remainingToZeroWon));
      setText('ustw-zero-sub', '물린 종목을 판 뒤 더 필요한 손실');
    }

    /* 오늘 할 일 1가지 */
    var msgEl = document.getElementById('ustw-msg');
    if (msgEl) {
      var cls = 'w-msg tip';
      var txt;
      if (cur.alreadyZero) {
        cls = 'w-msg ok';
        txt = '지금은 낼 세금이 없어요. 250만원 공제 안에 들어서 세금이 0원이에요.';
      } else if (inp.evalLossManwon > 0 && sim.savingsWon > 0) {
        txt = '오늘 할 일: 물린 종목을 ' + cfg.yearEnd.lastSellDate + '까지 팔면 세금이 ' + fmtWon(sim.savingsWon) + ' 줄어요.';
        if (sim.reachesZero && sim.excessLossWon > 0) {
          txt += ' 세금 0원에 필요한 손실은 ' + fmtManwon(plan.additionalLossToZeroWon) + '이에요.';
        }
      } else {
        txt = '오늘 할 일: ' + cfg.yearEnd.lastSellDate + '까지 파는 것만 올해 세금에 들어가요. 손실 종목이 있으면 그 전에 정리하세요.';
      }
      msgEl.className = cls;
      msgEl.textContent = txt;
    }

    var noteEl = document.getElementById('ustw-deadline-note');
    if (noteEl) {
      noteEl.textContent = '2026년은 ' + cfg.yearEnd.lastSellDate + '까지 팔아야 올해 양도분에 들어가요.';
    }
  }

  function renderCta(cfg) {
    var box = document.getElementById('ustw-cta');
    if (!box) return;
    var c = cfg.cta;
    if (c.enabled === false) { box.hidden = true; return; }
    box.hidden = false;
    setText('ustw-cta-title', c.title || '');
    setText('ustw-cta-desc', c.description || '');
    var url = String(c.url || '').trim();
    if (url && url !== '#') {
      box.href = url;
      if (c.openInNewTab !== false) box.target = '_blank'; else box.removeAttribute('target');
      box.rel = 'noopener noreferrer';
    } else {
      box.hidden = true;
    }
  }

  function renderLinks(cfg) {
    var list = document.getElementById('ustw-links');
    if (!list) return;
    var links = (cfg.cta.enabled === false) ? [] : (cfg.cta.links || []);
    list.innerHTML = '';
    for (var i = 0; i < links.length; i++) {
      if (!links[i] || !links[i].url) continue;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = links[i].url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = links[i].label || links[i].url;
      li.appendChild(a);
      list.appendChild(li);
    }
    if (!list.children.length) list.hidden = true;
  }

  /* ---------- iframe 높이 자동 조절(postMessage) ---------- */

  function contentHeight() {
    var root = document.getElementById('ustw-root');
    if (root && typeof root.getBoundingClientRect === 'function') {
      return Math.max(1, Math.ceil(root.getBoundingClientRect().bottom + (window.scrollY || 0) + 2));
    }
    var h = Math.ceil(document.documentElement.scrollHeight);
    if (document.body && document.body.scrollHeight > h) h = Math.ceil(document.body.scrollHeight);
    return h;
  }

  function postHeight() {
    if (typeof window === 'undefined' || !window.parent || window.parent === window) return;
    try {
      window.parent.postMessage({ type: POST_MESSAGE_TYPE, height: contentHeight() }, '*');
    } catch (e) { /* ignore */ }
  }

  /* ---------- DOM 초기화 ---------- */

  var state = { cfg: null, lastResult: null, bound: false };

  function numVal(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var n = Number(el.value);
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(n, 100000000);
  }

  function readInputs() {
    return {
      gainsManwon: numVal('ustw-gains'),
      lossesManwon: numVal('ustw-losses'),
      evalLossManwon: numVal('ustw-evalloss'),
      feesManwon: 0,
      autoFee: false
    };
  }

  function syncChips() {
    var chips = document.querySelectorAll('[data-target]');
    for (var i = 0; i < chips.length; i++) {
      var target = chips[i].getAttribute('data-target');
      var el = document.getElementById(target);
      var on = el && String(Number(el.value)) === chips[i].getAttribute('data-val');
      chips[i].classList.toggle('is-on', !!on);
    }
  }

  function renderDom() {
    state.cfg = getConfig();
    var res = calcAll(readInputs(), state.cfg.assumptions);
    state.lastResult = res;
    syncChips();
    paint(res, state.cfg);
    renderCta(state.cfg);
    renderLinks(state.cfg);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(postHeight);
    else postHeight();
    return res;
  }

  function applyDefaults() {
    var d = state.cfg.defaults;
    var map = { 'ustw-gains': d.gainsManwon, 'ustw-losses': d.lossesManwon, 'ustw-evalloss': d.evalLossManwon };
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        var el = document.getElementById(id);
        if (el) el.value = map[id];
      }
    }
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;

    var ids = ['ustw-gains', 'ustw-losses', 'ustw-evalloss'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.addEventListener('input', renderDom);
        el.addEventListener('change', renderDom);
      }
    }

    var chips = document.querySelectorAll('[data-target]');
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener('click', function () {
        var target = this.getAttribute('data-target');
        var el = document.getElementById(target);
        if (el) el.value = this.getAttribute('data-val');
        renderDom();
      });
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', postHeight);
      window.addEventListener('load', postHeight);
    }
    if (typeof ResizeObserver === 'function') {
      try {
        var root = document.getElementById('ustw-root') || document.body;
        new ResizeObserver(function () { postHeight(); }).observe(root);
      } catch (e) { /* ignore */ }
    }
  }

  function init() {
    if (typeof document === 'undefined') return null;
    state.cfg = getConfig();
    if (!document.getElementById('ustw-root')) return null;
    applyDefaults();
    bind();
    return renderDom();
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
    render: renderDom,
    getLastResult: function () { return state.lastResult; },
    POST_MESSAGE_TYPE: POST_MESSAGE_TYPE,
    FALLBACK_ASSUMPTIONS: FALLBACK_ASSUMPTIONS,
    FALLBACK_DEFAULTS: FALLBACK_DEFAULTS
  };
});
