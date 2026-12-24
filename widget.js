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

  /* ---------- 저장·복사 도우미 (이 브라우저에만 저장) ---------- */

  var SAVE_KEY = 'calc-hub:v1:us-stock-tax';
  var EXAMPLES = {
    'us-1500': { gains: 1500, losses: 300, evalloss: 500 },
    'us-1000-noloss': { gains: 1000, losses: 0, evalloss: 0 },
    'us-3000-bigloss': { gains: 3000, losses: 0, evalloss: 1500 }
  };

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        gains: numVal('ustw-gains'),
        losses: numVal('ustw-losses'),
        evalloss: numVal('ustw-evalloss')
      }));
    } catch (e) { /* ignore */ }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function clearState() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyText(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function buildSummary(res, cfg) {
    var cur = res.current, sim = res.simulation, inp = res.input;
    var line2;
    if (cur.alreadyZero) line2 = '낼 세금이 0원이에요. 250만원 공제 안에 들어서 더 팔 필요 없어요.';
    else line2 = '물린 종목 ' + fmtManwon(inp.evalLossManwon * 10000) + '을 팔면 세금 ' + fmtWon(sim.taxWon) + ' (' + fmtWon(sim.savingsWon) + ' 절약)';
    return [
      '올해 해외주식: 번 돈 ' + fmtManwon(inp.gainsManwon * 10000) + ' · 판 손실 ' + fmtManwon(inp.lossesManwon * 10000) + ' → 세금 ' + fmtWon(cur.taxWon),
      line2,
      '연말 매도 마감 ' + cfg.yearEnd.lastSellDate + ' · 참고용 계산기 허브'
    ].join('\n');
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

    /* 비교 막대 — 지금 세금 vs 손익통산 후 세금 */
    var maxTax = Math.max(cur.taxWon, sim.taxWon, 1);
    var nowBar = document.getElementById('ustw-bar-now');
    var afterBar = document.getElementById('ustw-bar-after');
    if (nowBar) nowBar.style.width = (cur.taxWon > 0 ? Math.max(2, (cur.taxWon / maxTax) * 100) : 0).toFixed(1) + '%';
    if (afterBar) afterBar.style.width = (sim.taxWon > 0 ? Math.max(2, (sim.taxWon / maxTax) * 100) : 0).toFixed(1) + '%';
    setText('ustw-bar-now-val', fmtWon(cur.taxWon));
    setText('ustw-bar-after-val', fmtWon(sim.taxWon));

    /* 그래서 지금 뭐 하면 되나요? */
    var msgEl = document.getElementById('ustw-msg');
    if (msgEl) {
      var txt;
      if (cur.alreadyZero) {
        txt = '지금은 낼 세금이 없어요. 250만원 공제 안에 들어서 세금이 0원이에요. 내년 5월 신고 기간만 챙기세요.';
      } else if (inp.evalLossManwon > 0 && sim.savingsWon > 0) {
        txt = '물린 종목을 ' + cfg.yearEnd.lastSellDate + '까지 팔면 세금이 ' + fmtWon(sim.savingsWon) + ' 줄어요.';
        if (sim.reachesZero && sim.excessLossWon > 0) {
          txt += ' 세금 0원에 필요한 손실은 ' + fmtManwon(plan.additionalLossToZeroWon) + '이에요.';
        }
      } else {
        txt = cfg.yearEnd.lastSellDate + '까지 파는 것만 올해 세금에 들어가요. 손실 종목이 있으면 그 전에 정리하세요.';
      }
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

  var ALLOWED_ORIGINS = ['https://choinkue.github.io', 'https://invest-join.tistory.com'];
  if (typeof window !== 'undefined' && window.location && /^https?:\/\//.test(window.location.origin) &&
      ALLOWED_ORIGINS.indexOf(window.location.origin) === -1) {
    ALLOWED_ORIGINS.push(window.location.origin); // 로컬·동일 출처 테스트 허용
  }

  function targetOrigin() {
    var ref = /^https?:\/\/[^\/?#]+/i.exec((typeof document !== 'undefined' && document.referrer) || '');
    if (ref && ALLOWED_ORIGINS.indexOf(ref[0]) !== -1) return ref[0];
    var own = window.location && window.location.origin;
    if (ALLOWED_ORIGINS.indexOf(own) !== -1) return own;
    return 'https://choinkue.github.io';
  }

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
      window.parent.postMessage({ type: POST_MESSAGE_TYPE, height: contentHeight() }, targetOrigin());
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

  function syncSliders() {
    var g = document.getElementById('ustw-gains-slider');
    var e = document.getElementById('ustw-evalloss-slider');
    if (g) g.value = String(Math.max(0, Math.min(5000, numVal('ustw-gains'))));
    if (e) e.value = String(Math.max(0, Math.min(3000, numVal('ustw-evalloss'))));
  }

  function syncChips() {
    var chips = document.querySelectorAll('[data-target]');
    for (var i = 0; i < chips.length; i++) {
      var target = chips[i].getAttribute('data-target');
      var el = document.getElementById(target);
      var on = el && String(Number(el.value)) === chips[i].getAttribute('data-val');
      chips[i].classList.toggle('is-on', !!on);
    }
    var echips = document.querySelectorAll('[data-example]');
    for (var e = 0; e < echips.length; e++) {
      var ex = EXAMPLES[echips[e].getAttribute('data-example')];
      var isOn = !!ex && String(ex.gains) === String(numVal('ustw-gains')) && String(ex.losses) === String(numVal('ustw-losses')) && String(ex.evalloss) === String(numVal('ustw-evalloss'));
      echips[e].classList.toggle('is-on', isOn);
      echips[e].setAttribute('aria-pressed', String(isOn));
    }
  }

  function renderDom() {
    state.cfg = getConfig();
    var res = calcAll(readInputs(), state.cfg.assumptions);
    state.lastResult = res;
    syncSliders();
    syncChips();
    paint(res, state.cfg);
    renderCta(state.cfg);
    renderLinks(state.cfg);
    saveState();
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

  function applyState(st) {
    if (!st) return;
    var map = { 'ustw-gains': st.gains, 'ustw-losses': st.losses, 'ustw-evalloss': st.evalloss };
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id) && map[id] !== undefined && isFinite(Number(map[id]))) {
        var el = document.getElementById(id);
        if (el) el.value = map[id];
      }
    }
  }

  function applyExample(id) {
    var ex = EXAMPLES[id];
    if (!ex) return;
    applyState(ex);
    renderDom();
  }

  function reset() {
    applyDefaults();
    clearState();
    var rb = document.getElementById('ustw-restored');
    if (rb) rb.hidden = true;
    renderDom();
  }

  function setBtnText(btn, text) {
    if (!btn) return;
    if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
    btn.textContent = text;
    setTimeout(function () { btn.textContent = btn.getAttribute('data-label'); }, 1800);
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

    var gs = document.getElementById('ustw-gains-slider');
    if (gs) gs.addEventListener('input', function () {
      var el = document.getElementById('ustw-gains');
      if (el) el.value = gs.value;
      renderDom();
    });
    var es = document.getElementById('ustw-evalloss-slider');
    if (es) es.addEventListener('input', function () {
      var el = document.getElementById('ustw-evalloss');
      if (el) el.value = es.value;
      renderDom();
    });

    var addBtns = document.querySelectorAll('[data-add-for]');
    for (var a = 0; a < addBtns.length; a++) {
      addBtns[a].addEventListener('click', function () {
        var el = document.getElementById(this.getAttribute('data-add-for'));
        if (!el) return;
        var cur = Number(el.value);
        if (!isFinite(cur)) cur = 0;
        el.value = String(Math.min(1000000, cur + Number(this.getAttribute('data-add'))));
        renderDom();
      });
    }
    var resetBtns = document.querySelectorAll('[data-reset-for]');
    for (var r = 0; r < resetBtns.length; r++) {
      resetBtns[r].addEventListener('click', function () {
        var el = document.getElementById(this.getAttribute('data-reset-for'));
        if (el) el.value = '0';
        renderDom();
      });
    }

    var chips = document.querySelectorAll('[data-target]');
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener('click', function () {
        var el = document.getElementById(this.getAttribute('data-target'));
        if (el) el.value = this.getAttribute('data-val');
        renderDom();
      });
    }
    var echips = document.querySelectorAll('[data-example]');
    for (var e = 0; e < echips.length; e++) {
      echips[e].addEventListener('click', function () { applyExample(this.getAttribute('data-example')); });
    }

    var copyBtn = document.getElementById('ustw-copy');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (!state.lastResult) return;
      var msg = document.getElementById('ustw-copy-msg');
      copyText(buildSummary(state.lastResult, state.cfg)).then(function (ok) {
        if (msg) msg.textContent = ok ? '요약을 복사했어요. 카톡·문자에 붙여 넣어 보세요.' : '복사가 잘 안 됐어요. 한 번 더 눌러 주세요.';
        setBtnText(copyBtn, ok ? '복사됐어요 ✓' : '다시 눌러 주세요');
      });
    });
    var resetBtn = document.getElementById('ustw-reset');
    if (resetBtn) resetBtn.addEventListener('click', reset);

    window.addEventListener('message', function (e) {
      if (ALLOWED_ORIGINS.indexOf(e.origin) === -1) return;
      var data = e.data;
      if (data && data.type === 'calc-hub:example' && data.widget === 'us-stock-tax') applyExample(data.example);
    });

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
    var saved = loadState();
    if (saved) {
      applyState(saved);
      var rb = document.getElementById('ustw-restored');
      if (rb) { rb.hidden = false; setTimeout(function () { rb.hidden = true; }, 7000); }
    }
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
