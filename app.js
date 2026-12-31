(() => {
  'use strict';

  const STORAGE_KEY = 'seal_pocket_data_v1';
  const LEGACY_STORAGE_KEY = 'pass_semester_simple_v1';
  const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const GRADE_ORDER = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'];
  const GRADE_POINTS = { A: 4.0, 'B+': 3.5, B: 3.0, 'C+': 2.5, C: 2.0, 'D+': 1.5, D: 1.0, F: 0.0 };
  const WISH_CATEGORIES = ['ไอที', 'แฟชั่น', 'เกม บันเทิง', 'เที่ยว', 'อื่นๆ'];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      activeTab: 'month',
      month: {
        cash: 4000,
        days: 20,
        saveGoal: 0,
        deductDorm: false,
        dormSource: 'A',
        expenses: [
          { id: 'exp_rice', name: 'ข้าว', amount: 150, cycle: 'day', essential: true },
          { id: 'exp_win', name: 'วินมอไซค์', amount: 40, cycle: 'day', essential: false },
          { id: 'exp_tea', name: 'ชานม', amount: 225, cycle: 'week', essential: false },
          { id: 'exp_coffee', name: 'กาแฟ', amount: 220, cycle: 'week', essential: false },
          { id: 'exp_game', name: 'เติมเกม', amount: 200, cycle: 'week', essential: false },
          { id: 'exp_bbq', name: 'หมูกระทะ', amount: 518, cycle: 'month', essential: false }
        ],
        recurringIncomes: [],
        bigExpenses: [],
        ledger: []
      },
      dorm: {
        active: 'A',
        A: {
          name: 'หอ A',
          rent: 4500,
          elecRate: 8,
          elecUnits: 120,
          acType: 'inverter',
          acHours: 8,
          otherUnits: 35,
          waterMode: 'unit',
          waterRate: 18,
          waterUnits: 6,
          waterFlat: 100,
          internet: 0,
          split: 1
        },
        B: {
          name: 'หอ B',
          rent: 5200,
          elecRate: 5,
          elecUnits: 120,
          acType: 'inverter',
          acHours: 8,
          otherUnits: 35,
          waterMode: 'unit',
          waterRate: 20,
          waterUnits: 6,
          waterFlat: 100,
          internet: 0,
          split: 1
        }
      },
      grade: {
        targetGPA: 3.5,
        prevCredits: '',
        prevGPAX: '',
        expandedId: 'c_grammar',
        scale: { A: 80, 'B+': 75, B: 70, 'C+': 65, C: 60, 'D+': 55, D: 50 },
        courses: [
          {
            id: 'c_grammar', name: 'Grammar', credits: 3,
            wWork: 30, wMid: 30, wFinal: 40,
            work: 25.5, mid: 24.3, finalPct: 70, finalRawMode: false, targetGrade: 'A'
          },
          {
            id: 'c_trans', name: 'Translation', credits: 3,
            wWork: 30, wMid: 30, wFinal: 40,
            work: 25, mid: 24, finalPct: 70, finalRawMode: false, targetGrade: 'A'
          },
          {
            id: 'c_lit', name: 'Literature', credits: 3,
            wWork: 30, wMid: 30, wFinal: 40,
            work: 21, mid: 20, finalPct: 68, finalRawMode: false, targetGrade: 'B+'
          },
          {
            id: 'c_stat', name: 'สถิติเบื้องต้น', credits: 3,
            wWork: 30, wMid: 30, wFinal: 40,
            work: 26, mid: 23, finalPct: 72, finalRawMode: false, targetGrade: 'A'
          }
        ],
        attendance: { totalClasses: 15, maxAbsentPct: 20, absentNow: 1 },
        dropCourseId: 'c_lit'
      },
      wish: {
        selectedId: 'w_shoe',
        filter: 'ทั้งหมด',
        rateUnit: 'day',
        items: [
          { id: 'w_shoe', name: 'รองเท้าผ้าใบ', price: 2990, saved: 500, dailySave: 40, category: 'แฟชั่น', bought: false },
          { id: 'w_con', name: 'บัตรคอนเสิร์ต', price: 3500, saved: 1000, dailySave: 40, category: 'เกม บันเทิง', bought: false },
          { id: 'w_trip', name: 'ทริปกับเพื่อน', price: 4000, saved: 800, dailySave: 40, category: 'เที่ยว', bought: false },
          { id: 'w_hp', name: 'หูฟังไร้สาย', price: 1990, saved: 600, dailySave: 40, category: 'ไอที', bought: false }
        ]
      }
    };
  }

  function mergeDeep(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    const out = Array.isArray(base) ? [...base] : { ...base };
    for (const k of Object.keys(base)) {
      if (Object.prototype.hasOwnProperty.call(saved, k)) {
        if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k])) {
          out[k] = mergeDeep(base[k], saved[k]);
        } else {
          out[k] = saved[k];
        }
      }
    }
    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return defaultState();
      return mergeDeep(defaultState(), JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let lastDormUndo = null;
  let toastTimer = null;
  const uiOpen = { ac: false, att: false, drop: false };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
    if (window.AppSync?.onStateSaved) {
      window.AppSync.onStateSaved(state);
    }
  }

  function fmt(n, digits = 0) {
    const num = Number(n) || 0;
    return num.toLocaleString('th-TH', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function addDaysDate(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + Math.max(0, Math.round(days)));
    return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]}`;
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, Number(v) || 0));
  }

  function cycleLabel(cycle) {
    if (cycle === 'day') return 'ต่อวัน';
    if (cycle === 'week') return 'ต่ออาทิตย์';
    return 'ต่อเดือน';
  }

  function cycleDivisor(cycle) {
    if (cycle === 'day') return 1;
    if (cycle === 'week') return 7;
    return 30;
  }

  function dailyFromItem(item) {
    return (Number(item.amount) || 0) / cycleDivisor(item.cycle);
  }

  function calcDorm(d) {
    const rent = Number(d.rent) || 0;
    const elec = (Number(d.elecRate) || 0) * (Number(d.elecUnits) || 0);
    let water = 0;
    if (d.waterMode === 'unit') {
      water = (Number(d.waterRate) || 0) * (Number(d.waterUnits) || 0);
    } else if (d.waterMode === 'flat') {
      water = (Number(d.waterFlat) || 0) * Math.max(1, Number(d.split) || 1);
    }
    const internet = Number(d.internet) || 0;
    const split = Math.max(1, Math.round(Number(d.split) || 1));
    const total = rent + elec + water + internet;
    const perPerson = total / split;
    return { rent, elec, water, internet, split, total, perPerson, yearly: perPerson * 12 };
  }

  function calcAcUnits(d) {
    const other = Number(d.otherUnits) || 0;
    const hours = Number(d.acHours) || 0;
    if (d.acType === 'inverter') return Math.round(other + hours * 15);
    if (d.acType === 'standard') return Math.round(other + hours * 24);
    return Math.round(other);
  }

  function calcMonth() {
    const m = state.month;
    const cash = Number(m.cash) || 0;
    const days = Math.max(1, Math.round(Number(m.days) || 1));
    const saveGoal = Number(m.saveGoal) || 0;
    const dormData = calcDorm(state.dorm[m.dormSource || 'A']);
    const dormDeduction = m.deductDorm ? dormData.perPerson : 0;

    let recurringIncomeTotal = 0;
    for (const inc of m.recurringIncomes) {
      recurringIncomeTotal += dailyFromItem(inc) * days;
    }

    const spendable = cash + recurringIncomeTotal - saveGoal - dormDeduction;
    const dailyLimit = spendable / days;
    const dailySpend = m.expenses.reduce((sum, e) => sum + dailyFromItem(e), 0);

    let surviveDays = 0;
    if (spendable <= 0) surviveDays = 0;
    else if (dailySpend <= 0) surviveDays = days;
    else surviveDays = Math.floor(spendable / dailySpend);

    const today = todayISO();
    const todaySpent = m.ledger
      .filter((x) => x.date === today && x.type === 'expense')
      .reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const todayIncome = m.ledger
      .filter((x) => x.date === today && x.type === 'income')
      .reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const todayRemaining = Math.max(0, dailyLimit) - todaySpent + todayIncome;

    return {
      cash, days, saveGoal, dormData, dormDeduction,
      recurringIncomeTotal, spendable, dailyLimit, dailySpend,
      surviveDays, surviveDate: addDaysDate(Math.min(surviveDays, 365)),
      targetDate: addDaysDate(days),
      todaySpent, todayIncome, todayRemaining,
      isSafe: dailySpend <= dailyLimit && spendable > 0
    };
  }

  function letterFromScore(pct, scale) {
    for (const g of GRADE_ORDER) {
      if (g === 'F') return 'F';
      if (pct >= (Number(scale[g]) || 0)) return g;
    }
    return 'F';
  }

  function calcCourse(c, scale) {
    const wWork = Number(c.wWork) || 0;
    const wMid = Number(c.wMid) || 0;
    const wFinal = Math.max(0, Number(c.wFinal) || 0);
    const work = clamp(c.work, 0, wWork);
    const mid = clamp(c.mid, 0, wMid);
    const finalPct = clamp(c.finalPct, 0, 100);
    const finalScore = (finalPct / 100) * wFinal;
    const total = work + mid + finalScore;
    const letter = letterFromScore(total, scale);
    const point = GRADE_POINTS[letter] ?? 0;

    const targetCutoff = Number(scale[c.targetGrade] ?? scale.A);
    const needScore = targetCutoff - (work + mid);
    const reqFinalPct = wFinal > 0 ? (needScore / wFinal) * 100 : (needScore <= 0 ? 0 : 999);

    return { wWork, wMid, wFinal, work, mid, finalPct, finalScore, total, letter, point, reqFinalPct };
  }

  function calcGradeSummary(excludeCourseId = null) {
    const courses = state.grade.courses.filter((c) => c.id !== excludeCourseId);
    let totalCredits = 0;
    let totalPoints = 0;
    for (const c of courses) {
      const credits = Number(c.credits) || 0;
      const res = calcCourse(c, state.grade.scale);
      totalCredits += credits;
      totalPoints += credits * res.point;
    }
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
    const prevCredits = Number(state.grade.prevCredits) || 0;
    const prevGPAX = Number(state.grade.prevGPAX) || 0;
    const hasGPAX = prevCredits > 0 && state.grade.prevGPAX !== '';
    const gpax = hasGPAX
      ? (prevCredits * prevGPAX + totalPoints) / (prevCredits + totalCredits)
      : null;
    return { totalCredits, totalPoints, gpa, gpax, hasGPAX };
  }

  function showToast(msg, actionLabel = null, onAction = null) {
    const el = document.getElementById('toast');
    const msgEl = document.getElementById('toastMessage');
    const actEl = document.getElementById('toastAction');
    msgEl.textContent = msg;
    if (actionLabel && onAction) {
      actEl.textContent = actionLabel;
      actEl.hidden = false;
      actEl.onclick = () => {
        onAction();
        el.hidden = true;
      };
    } else {
      actEl.hidden = true;
      actEl.onclick = null;
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
  }

  function openModal(title, html, onMount) {
    document.getElementById('modalTitle').textContent = title;
    const body = document.getElementById('modalBody');
    body.innerHTML = html;
    document.getElementById('modalBackdrop').hidden = false;
    if (onMount) onMount(body);
  }

  function closeModal() {
    document.getElementById('modalBackdrop').hidden = true;
    document.getElementById('modalBody').innerHTML = '';
  }

  document.getElementById('modalClose').addEventListener('click', closeModal);
  let modalMouseDownOnBackdrop = false;
  document.getElementById('modalBackdrop').addEventListener('mousedown', (e) => {
    modalMouseDownOnBackdrop = e.target.id === 'modalBackdrop';
  });
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (modalMouseDownOnBackdrop && e.target.id === 'modalBackdrop') closeModal();
    modalMouseDownOnBackdrop = false;
  });

  // Tab navigation
  function switchTab(tab) {
    state.activeTab = tab;
    saveState();
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.target === tab);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.dataset.tab === tab);
    });
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.target));
  });

  // ======================== RENDER MONTH TAB ========================
  function renderMonthHero() {
    const el = document.getElementById('monthHero');
    if (!el) return;
    const c = calcMonth();
    const statusClass = c.spendable <= 0 ? 'bad' : (c.isSafe ? 'ok' : (c.surviveDays >= c.days * 0.7 ? 'warn' : 'bad'));
    const headline = c.spendable <= 0
      ? 'เงินไม่พอหักรายจ่ายคงที่'
      : c.isSafe
        ? `อยู่รอดถึง ${c.targetDate}`
        : `เงินหมดวันที่ ${c.surviveDate}`;

    const badgeText = c.spendable <= 0
      ? 'ต้องลดรายจ่าย/เงินเก็บ'
      : c.isSafe
        ? `เหลือวันละ ${fmt(Math.max(0, c.dailyLimit - c.dailySpend))} ฿`
        : `เกินเป้าวันละ ${fmt(c.dailySpend - Math.max(0, c.dailyLimit))} ฿`;

    const shownBlocks = Math.min(c.days, 30);
    const ratio = c.days > 0 ? Math.min(1, c.surviveDays / c.days) : 0;
    const filledCount = Math.round(ratio * shownBlocks);
    let blocksHtml = '';
    for (let i = 0; i < shownBlocks; i++) {
      const cls = c.isSafe ? 'ok-fill' : (i < filledCount ? 'filled' : 'short');
      blocksHtml += `<span class="survival-block ${cls}"></span>`;
    }

    el.innerHTML = `
      <div class="hero-top">
        <div>
          <div class="hero-label">สรุปกระแสเงินสดเดือนนี้</div>
          <div class="hero-value ${statusClass}">${esc(headline)}</div>
        </div>
        <span class="badge ${statusClass}">${esc(badgeText)}</span>
      </div>
      <div class="hero-meta">
        <span>ตอนนี้ใช้วันละ <strong>${fmt(c.dailySpend)} ฿</strong></span>
        <span>ต้องไม่เกินวันละ <strong>${fmt(Math.max(0, c.dailyLimit))} ฿</strong></span>
        ${c.deductDorm ? `<span>หักค่าหอแล้ว <strong>${fmt(c.dormDeduction)} ฿</strong></span>` : ''}
      </div>
      <div class="survival-wrap">
        <div class="survival-blocks">${blocksHtml}</div>
        <div class="survival-caption">
          <span>พออีก ${Math.min(c.surviveDays, c.days)} วัน จาก ${c.days} วัน</span>
          <span>เป้า ${c.targetDate}</span>
        </div>
      </div>
    `;
  }

  function renderMonth() {
    const panel = document.getElementById('tab-month');
    const m = state.month;
    const c = calcMonth();
    const dormA = calcDorm(state.dorm.A);
    const dormB = calcDorm(state.dorm.B);
    const bigTotal = m.bigExpenses.reduce((s, b) => s + (Number(b.amount) || 0), 0);

    panel.innerHTML = `
      <div class="hero-card" id="monthHero"></div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">บัญชีรับจ่ายวันนี้</h2>
            <div class="card-subtitle">วันนี้ใช้ได้อีก <strong>${fmt(c.todayRemaining)} ฿</strong> (จ่ายไป ${fmt(c.todaySpent)} ฿${c.todayIncome > 0 ? ` · รับ ${fmt(c.todayIncome)} ฿` : ''})</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnAddLedger">+ จด</button>
        </div>
        ${m.ledger.length === 0
          ? `<div class="empty-text">ยังไม่มีรายการจดวันนี้ กด "+ จด" เพื่อบันทึกรายรับหรือรายจ่าย</div>`
          : `<div class="ledger-list">${m.ledger.slice(0, 8).map((x) => `
              <div class="ledger-row">
                <div>
                  <div style="font-weight:500">${esc(x.title)}</div>
                  <div style="font-size:0.78rem;color:var(--text-muted)">${esc(x.date)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="ledger-amt ${x.type}">${x.type === 'income' ? '+' : '-'}${fmt(x.amount)} ฿</span>
                  <button type="button" class="icon-x" data-del-ledger="${x.id}" aria-label="ลบ">&times;</button>
                </div>
              </div>
            `).join('')}</div>`
        }
      </div>

      <div class="card">
        <div class="field-group">
          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">มีเงินตอนนี้</span>
              <span class="num-inline">
                <input type="number" class="num-input" id="mCashNum" min="0" max="100000" step="100" value="${m.cash}">
                <span class="num-unit">฿</span>
              </span>
            </div>
            <input type="range" id="mCashRange" min="0" max="30000" step="100" value="${clamp(m.cash, 0, 30000)}">
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">ต้องอยู่ให้ถึง <span class="slider-sub" id="mTargetDateSub">(${c.targetDate})</span></span>
              <span class="num-inline">
                <input type="number" class="num-input small" id="mDaysNum" min="1" max="90" step="1" value="${m.days}">
                <span class="num-unit">วัน</span>
              </span>
            </div>
            <input type="range" id="mDaysRange" min="1" max="60" step="1" value="${clamp(m.days, 1, 60)}">
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">อยากให้เหลือเก็บ</span>
              <span class="num-inline">
                <input type="number" class="num-input" id="mSaveNum" min="0" max="50000" step="100" value="${m.saveGoal}">
                <span class="num-unit">฿</span>
              </span>
            </div>
            <input type="range" id="mSaveRange" min="0" max="10000" step="100" value="${clamp(m.saveGoal, 0, 10000)}">
          </div>

          <hr class="divider">

          <div class="toggle-row">
            <div>
              <div class="slider-label">หักค่าหอด้วย</div>
              <div class="slider-sub">เชื่อมจากหน้าค่าหอ: ${esc(state.dorm[m.dormSource].name)} (${fmt(c.dormData.perPerson)} ฿/เดือน)</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <select class="select-sm" id="mDormSource">
                <option value="A" ${m.dormSource === 'A' ? 'selected' : ''}>${esc(state.dorm.A.name)} (${fmt(dormA.perPerson)})</option>
                <option value="B" ${m.dormSource === 'B' ? 'selected' : ''}>${esc(state.dorm.B.name)} (${fmt(dormB.perPerson)})</option>
              </select>
              <label class="switch">
                <input type="checkbox" id="mDeductDorm" ${m.deductDorm ? 'checked' : ''}>
                <span class="switch-slider"></span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ใช้อะไรบ้าง</h2>
            <div class="card-subtitle">รวมเฉลี่ยวันละ <strong id="mDailySpendSub">${fmt(c.dailySpend)} ฿</strong></div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btnSurvivePlan">หาทางรอดให้หน่อย</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnAddExpense">+ เพิ่ม</button>
          </div>
        </div>
        <div class="item-list">
          ${m.expenses.map((item) => {
            const maxRange = item.cycle === 'day' ? 600 : item.cycle === 'week' ? 3000 : 15000;
            const step = item.cycle === 'day' ? 5 : item.cycle === 'week' ? 10 : 50;
            return `
              <div class="expense-item" data-exp-id="${item.id}">
                <div class="expense-head">
                  <div class="expense-name-wrap">
                    <span class="expense-name">${esc(item.name)}</span>
                    ${item.essential ? `<span class="badge ok">จำเป็น</span>` : ''}
                  </div>
                  <div class="expense-controls">
                    <select class="select-sm" data-exp-cycle="${item.id}">
                      <option value="day" ${item.cycle === 'day' ? 'selected' : ''}>ต่อวัน</option>
                      <option value="week" ${item.cycle === 'week' ? 'selected' : ''}>ต่ออาทิตย์</option>
                      <option value="month" ${item.cycle === 'month' ? 'selected' : ''}>ต่อเดือน</option>
                    </select>
                    <span class="num-inline">
                      <input type="number" class="num-input small" data-exp-num="${item.id}" min="0" max="50000" step="${step}" value="${item.amount}">
                      <span class="num-unit">฿</span>
                    </span>
                    <button type="button" class="icon-x" data-del-exp="${item.id}" aria-label="ลบรายการ">&times;</button>
                  </div>
                </div>
                <input type="range" data-exp-range="${item.id}" min="0" max="${maxRange}" step="${step}" value="${clamp(item.amount, 0, maxRange)}">
                <div class="slider-sub" data-exp-daily="${item.id}">เฉลี่ยวันละ ${fmt(dailyFromItem(item), 1)} ฿</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">เครื่องมือเพิ่มเติม</h2>
        </div>
        <div class="field-group">
          <details class="details-box" ${m.recurringIncomes.length ? 'open' : ''}>
            <summary class="details-summary">
              <span>เงินเข้าเป็นรอบ (ที่บ้านโอน / พาร์ทไทม์)</span>
              <span class="badge primary">+${fmt(c.recurringIncomeTotal)} ฿</span>
            </summary>
            <div class="details-content">
              ${m.recurringIncomes.length === 0
                ? `<div class="empty-text" style="padding:4px 0">ยังไม่มีรายการเงินเข้าเป็นรอบ</div>`
                : m.recurringIncomes.map((inc) => `
                  <div class="ledger-row">
                    <span>${esc(inc.name)} (${cycleLabel(inc.cycle)})</span>
                    <div style="display:flex;align-items:center;gap:8px">
                      <strong style="color:var(--success)">+${fmt(inc.amount)} ฿</strong>
                      <button type="button" class="icon-x" data-del-inc="${inc.id}">&times;</button>
                    </div>
                  </div>
                `).join('')
              }
              <button type="button" class="btn btn-sm" id="btnAddIncome">+ เพิ่มเงินเข้าเป็นรอบ</button>
            </div>
          </details>

          <details class="details-box" ${m.bigExpenses.length ? 'open' : ''}>
            <summary class="details-summary">
              <span>ก้อนใหญ่ของเทอม (ค่าเทอม / ชุด / กิจกรรม)</span>
              <span class="badge">${fmt(bigTotal)} ฿</span>
            </summary>
            <div class="details-content">
              ${m.bigExpenses.length === 0
                ? `<div class="empty-text" style="padding:4px 0">ยังไม่มีรายการก้อนใหญ่</div>`
                : m.bigExpenses.map((b) => `
                  <div class="ledger-row">
                    <span>${esc(b.name)} ${b.note ? `<span class="slider-sub">(${esc(b.note)})</span>` : ''}</span>
                    <div style="display:flex;align-items:center;gap:8px">
                      <strong>${fmt(b.amount)} ฿</strong>
                      <button type="button" class="icon-x" data-del-big="${b.id}">&times;</button>
                    </div>
                  </div>
                `).join('')
              }
              ${bigTotal > 0 ? `<div class="slider-sub">แนะนำเก็บสำรองเดือนละประมาณ <strong>${fmt(bigTotal / 4)} ฿</strong> (หาร 4 เดือน/เทอม)</div>` : ''}
              <button type="button" class="btn btn-sm" id="btnAddBig">+ เพิ่มก้อนใหญ่</button>
            </div>
          </details>
        </div>
      </div>
    `;

    renderMonthHero();
    bindMonthEvents();
  }

  function bindMonthEvents() {
    const m = state.month;
    const syncPair = (rangeId, numId, key, extra) => {
      const range = document.getElementById(rangeId);
      const num = document.getElementById(numId);
      const update = (val) => {
        m[key] = Math.max(key === 'days' ? 1 : 0, Number(val) || 0);
        if (range) range.value = clamp(m[key], Number(range.min), Number(range.max));
        if (num) num.value = m[key];
        if (extra) extra();
        saveState();
        renderMonthHero();
      };
      range?.addEventListener('input', (e) => update(e.target.value));
      num?.addEventListener('input', (e) => update(e.target.value));
    };

    syncPair('mCashRange', 'mCashNum', 'cash');
    syncPair('mDaysRange', 'mDaysNum', 'days', () => {
      const sub = document.getElementById('mTargetDateSub');
      if (sub) sub.textContent = `(${addDaysDate(m.days)})`;
    });
    syncPair('mSaveRange', 'mSaveNum', 'saveGoal');

    document.getElementById('mDormSource')?.addEventListener('change', (e) => {
      m.dormSource = e.target.value;
      saveState();
      renderMonth();
    });

    document.getElementById('mDeductDorm')?.addEventListener('change', (e) => {
      m.deductDorm = e.target.checked;
      saveState();
      renderMonthHero();
    });

    // Expense sliders
    document.querySelectorAll('[data-exp-range]').forEach((el) => {
      el.addEventListener('input', (e) => {
        const id = e.target.dataset.expRange;
        const item = m.expenses.find((x) => x.id === id);
        if (!item) return;
        item.amount = Number(e.target.value) || 0;
        const num = document.querySelector(`[data-exp-num="${id}"]`);
        if (num) num.value = item.amount;
        const dailyEl = document.querySelector(`[data-exp-daily="${id}"]`);
        if (dailyEl) dailyEl.textContent = `เฉลี่ยวันละ ${fmt(dailyFromItem(item), 1)} ฿`;
        const sumEl = document.getElementById('mDailySpendSub');
        if (sumEl) sumEl.textContent = `${fmt(calcMonth().dailySpend)} ฿`;
        saveState();
        renderMonthHero();
      });
    });

    document.querySelectorAll('[data-exp-num]').forEach((el) => {
      el.addEventListener('input', (e) => {
        const id = e.target.dataset.expNum;
        const item = m.expenses.find((x) => x.id === id);
        if (!item) return;
        item.amount = Math.max(0, Number(e.target.value) || 0);
        const range = document.querySelector(`[data-exp-range="${id}"]`);
        if (range) range.value = clamp(item.amount, Number(range.min), Number(range.max));
        const dailyEl = document.querySelector(`[data-exp-daily="${id}"]`);
        if (dailyEl) dailyEl.textContent = `เฉลี่ยวันละ ${fmt(dailyFromItem(item), 1)} ฿`;
        const sumEl = document.getElementById('mDailySpendSub');
        if (sumEl) sumEl.textContent = `${fmt(calcMonth().dailySpend)} ฿`;
        saveState();
        renderMonthHero();
      });
    });

    document.querySelectorAll('[data-exp-cycle]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const id = e.target.dataset.expCycle;
        const item = m.expenses.find((x) => x.id === id);
        if (!item) return;
        item.cycle = e.target.value;
        saveState();
        renderMonth();
      });
    });

    document.querySelectorAll('[data-del-exp]').forEach((el) => {
      el.addEventListener('click', () => {
        m.expenses = m.expenses.filter((x) => x.id !== el.dataset.delExp);
        saveState();
        renderMonth();
      });
    });

    document.querySelectorAll('[data-del-ledger]').forEach((el) => {
      el.addEventListener('click', () => {
        const entry = m.ledger.find((x) => x.id === el.dataset.delLedger);
        if (entry && entry.adjustedCash) {
          m.cash = Math.max(0, m.cash + (entry.type === 'income' ? -entry.amount : entry.amount));
        }
        m.ledger = m.ledger.filter((x) => x.id !== el.dataset.delLedger);
        saveState();
        renderMonth();
      });
    });

    document.querySelectorAll('[data-del-inc]').forEach((el) => {
      el.addEventListener('click', () => {
        m.recurringIncomes = m.recurringIncomes.filter((x) => x.id !== el.dataset.delInc);
        saveState();
        renderMonth();
      });
    });

    document.querySelectorAll('[data-del-big]').forEach((el) => {
      el.addEventListener('click', () => {
        m.bigExpenses = m.bigExpenses.filter((x) => x.id !== el.dataset.delBig);
        saveState();
        renderMonth();
      });
    });

    // Add ledger modal
    document.getElementById('btnAddLedger')?.addEventListener('click', () => {
      openModal('จดรายรับ / รายจ่าย', `
        <div class="segmented" id="ldgTypeSeg">
          <button type="button" class="seg-btn active" data-type="expense">รายจ่าย</button>
          <button type="button" class="seg-btn" data-type="income">รายรับ</button>
        </div>
        <div class="form-field">
          <label>รายการ</label>
          <input class="input" id="ldgTitle" placeholder="เช่น ข้าวมันไก่, แม่โอนให้">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>จำนวนเงิน (฿)</label>
            <input class="input" id="ldgAmount" type="number" min="1" step="1" placeholder="0">
          </div>
          <div class="form-field">
            <label>วันที่</label>
            <input class="input" id="ldgDate" type="date" value="${todayISO()}">
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--text-muted)">
          <input type="checkbox" id="ldgAdjustCash" checked>
          ปรับยอด "มีเงินตอนนี้" ตามรายการนี้ด้วย
        </label>
        <button type="button" class="btn btn-primary btn-block" id="ldgSave">บันทึก</button>
      `, (body) => {
        let type = 'expense';
        body.querySelectorAll('[data-type]').forEach((b) => {
          b.addEventListener('click', () => {
            type = b.dataset.type;
            body.querySelectorAll('[data-type]').forEach((x) => x.classList.toggle('active', x === b));
          });
        });
        body.querySelector('#ldgSave').addEventListener('click', () => {
          const title = body.querySelector('#ldgTitle').value.trim() || (type === 'expense' ? 'รายจ่าย' : 'รายรับ');
          const amount = Number(body.querySelector('#ldgAmount').value) || 0;
          const date = body.querySelector('#ldgDate').value || todayISO();
          if (amount <= 0) return;
          const adjustedCash = body.querySelector('#ldgAdjustCash').checked;
          m.ledger.unshift({ id: uid('ldg'), type, title, amount, date, adjustedCash });
          if (adjustedCash) {
            m.cash = Math.max(0, m.cash + (type === 'income' ? amount : -amount));
          }
          saveState();
          closeModal();
          renderMonth();
          showToast('บันทึกรายการแล้ว');
        });
      });
    });

    // Add expense modal
    document.getElementById('btnAddExpense')?.addEventListener('click', () => {
      openModal('เพิ่มรายการค่าใช้จ่าย', `
        <div class="form-field">
          <label>ชื่อรายการ</label>
          <input class="input" id="newExpName" placeholder="เช่น ค่าเดินทาง, สมัครสตรีมมิ่ง">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>จำนวนเงิน (฿)</label>
            <input class="input" id="newExpAmt" type="number" min="0" step="1" value="100">
          </div>
          <div class="form-field">
            <label>รอบจ่าย</label>
            <select class="input" id="newExpCycle">
              <option value="day">ต่อวัน</option>
              <option value="week">ต่ออาทิตย์</option>
              <option value="month">ต่อเดือน</option>
            </select>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;color:var(--text-muted)">
          <input type="checkbox" id="newExpEss">
          เป็นรายจ่ายจำเป็น (ไม่ให้ระบบแนะนำลด)
        </label>
        <button type="button" class="btn btn-primary btn-block" id="newExpSave">เพิ่มรายการ</button>
      `, (body) => {
        body.querySelector('#newExpSave').addEventListener('click', () => {
          const name = body.querySelector('#newExpName').value.trim();
          if (!name) return;
          m.expenses.push({
            id: uid('exp'),
            name,
            amount: Math.max(0, Number(body.querySelector('#newExpAmt').value) || 0),
            cycle: body.querySelector('#newExpCycle').value,
            essential: body.querySelector('#newExpEss').checked
          });
          saveState();
          closeModal();
          renderMonth();
        });
      });
    });

    // Survival suggestion modal
    document.getElementById('btnSurvivePlan')?.addEventListener('click', () => {
      const c = calcMonth();
      const gap = c.dailySpend - Math.max(0, c.dailyLimit);
      if (gap <= 0 && c.spendable > 0) {
        openModal('แผนการอยู่รอด', `<div class="compare-banner" style="background:var(--success-soft);color:var(--success)">ตอนนี้ใช้เงินอยู่ในงบแล้ว อยู่รอดถึง ${c.targetDate} แน่นอน!</div>`);
        return;
      }
      let remainingGap = Math.max(0, gap);
      const candidates = [...m.expenses]
        .filter((x) => !x.essential && x.amount > 0)
        .sort((a, b) => dailyFromItem(b) - dailyFromItem(a));

      const plan = [];
      for (const item of candidates) {
        if (remainingGap <= 0.1) break;
        const dVal = dailyFromItem(item);
        const cutDaily = Math.min(dVal, remainingGap);
        const cutAmount = Math.round(cutDaily * cycleDivisor(item.cycle));
        const newAmount = Math.max(0, Math.round(item.amount - cutAmount));
        plan.push({ id: item.id, name: item.name, cycle: item.cycle, oldAmt: item.amount, newAmt: newAmount, savedDaily: cutDaily });
        remainingGap -= cutDaily;
      }

      openModal('หาทางรอดให้หน่อย', plan.length === 0
        ? `<div class="empty-text">ไม่มีรายการฟุ่มเฟือยที่ลดเพิ่มได้ ลองเพิ่มเงินเข้าหรือลดเป้าหมายเงินเก็บ</div>`
        : `
          <div class="card-subtitle">ต้องลดเพิ่มประมาณ <strong>${fmt(gap, 1)} ฿/วัน</strong> (ไม่แตะรายการจำเป็นอย่างข้าว)</div>
          <div class="item-list">
            ${plan.map((p) => `
              <div class="suggestion-item">
                <div>
                  <div style="font-weight:600">${esc(p.name)} (${cycleLabel(p.cycle)})</div>
                  <div class="slider-sub">${fmt(p.oldAmt)} ฿ → <strong>${fmt(p.newAmt)} ฿</strong> (ประหยัด ${fmt(p.savedDaily, 1)} ฿/วัน)</div>
                </div>
              </div>
            `).join('')}
          </div>
          ${remainingGap > 1 ? `<div class="slider-sub" style="color:var(--warning)">ลดรายการฟุ่มเฟือยหมดแล้วยังขาดอีก ${fmt(remainingGap, 1)} ฿/วัน</div>` : ''}
          <button type="button" class="btn btn-primary btn-block" id="btnApplyPlan">ปรับตามแผนนี้เลย</button>
        `, (body) => {
          body.querySelector('#btnApplyPlan')?.addEventListener('click', () => {
            for (const p of plan) {
              const target = m.expenses.find((x) => x.id === p.id);
              if (target) target.amount = p.newAmt;
            }
            saveState();
            closeModal();
            renderMonth();
            showToast('ปรับงบตามแผนแล้ว');
          });
        });
    });

    // Add recurring income
    document.getElementById('btnAddIncome')?.addEventListener('click', () => {
      openModal('เพิ่มเงินเข้าเป็นรอบ', `
        <div class="form-field">
          <label>แหล่งรายได้</label>
          <input class="input" id="incName" placeholder="เช่น ที่บ้านโอน, งานพาร์ทไทม์">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>จำนวนเงิน (฿)</label>
            <input class="input" id="incAmt" type="number" min="1" value="1500">
          </div>
          <div class="form-field">
            <label>ความถี่</label>
            <select class="input" id="incCycle">
              <option value="week">ต่ออาทิตย์</option>
              <option value="month">ต่อเดือน</option>
              <option value="day">ต่อวัน</option>
            </select>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="incSave">บันทึก</button>
      `, (body) => {
        body.querySelector('#incSave').addEventListener('click', () => {
          const name = body.querySelector('#incName').value.trim();
          const amount = Number(body.querySelector('#incAmt').value) || 0;
          if (!name || amount <= 0) return;
          m.recurringIncomes.push({ id: uid('inc'), name, amount, cycle: body.querySelector('#incCycle').value });
          saveState();
          closeModal();
          renderMonth();
        });
      });
    });

    // Add big expense
    document.getElementById('btnAddBig')?.addEventListener('click', () => {
      openModal('เพิ่มรายจ่ายก้อนใหญ่ของเทอม', `
        <div class="form-field">
          <label>รายการ</label>
          <input class="input" id="bigName" placeholder="เช่น ค่าเทอม, ค่าหนังสือ, ค่ายคณะ">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>จำนวนเงิน (฿)</label>
            <input class="input" id="bigAmt" type="number" min="1" value="2000">
          </div>
          <div class="form-field">
            <label>หมายเหตุ (ถ้ามี)</label>
            <input class="input" id="bigNote" placeholder="เช่น เดือนมี.ค.">
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="bigSave">บันทึก</button>
      `, (body) => {
        body.querySelector('#bigSave').addEventListener('click', () => {
          const name = body.querySelector('#bigName').value.trim();
          const amount = Number(body.querySelector('#bigAmt').value) || 0;
          if (!name || amount <= 0) return;
          m.bigExpenses.push({ id: uid('big'), name, amount, note: body.querySelector('#bigNote').value.trim() });
          saveState();
          closeModal();
          renderMonth();
        });
      });
    });
  }

  // ======================== RENDER DORM TAB ========================
  function renderDormHero() {
    const el = document.getElementById('dormHero');
    if (!el) return;
    const key = state.dorm.active;
    const d = state.dorm[key];
    const c = calcDorm(d);
    const ca = calcDorm(state.dorm.A);
    const cb = calcDorm(state.dorm.B);
    const diff = ca.perPerson - cb.perPerson;

    let compareText = 'สองที่นี้จ่ายเท่ากัน';
    if (diff < 0) {
      compareText = `${state.dorm.A.name} ถูกกว่าเดือนละ ${fmt(Math.abs(diff))} ฿ (ปีละ ${fmt(Math.abs(diff) * 12)} ฿)`;
    } else if (diff > 0) {
      compareText = `${state.dorm.B.name} ถูกกว่าเดือนละ ${fmt(Math.abs(diff))} ฿ (ปีละ ${fmt(Math.abs(diff) * 12)} ฿)`;
    }

    el.innerHTML = `
      <div class="hero-top">
        <div>
          <div class="hero-label">${esc(d.name)} · ${c.split > 1 ? `จ่ายคนละ (หาร ${c.split} คน จาก ${fmt(c.total)} ฿)` : 'จ่ายเดือนละ'}</div>
          <div class="hero-value">${fmt(c.perPerson)} ฿</div>
        </div>
        <span class="badge primary">ปีละ ${fmt(c.yearly)} ฿</span>
      </div>
      <div class="hero-meta">
        <span>ค่าห้อง <strong>${fmt(c.rent)} ฿</strong></span>
        <span>ค่าไฟ <strong>${fmt(c.elec)} ฿</strong></span>
        <span>ค่าน้ำ <strong>${fmt(c.water)} ฿</strong></span>
        <span>ค่าเน็ต <strong>${fmt(c.internet)} ฿</strong></span>
      </div>
      <div class="compare-banner" style="margin-top:12px">${esc(compareText)}</div>
    `;
  }

  function renderDormCompareTable() {
    const el = document.getElementById('dormCompareTable');
    if (!el) return;
    const ca = calcDorm(state.dorm.A);
    const cb = calcDorm(state.dorm.B);
    el.innerHTML = `
      <table class="compare-table">
        <thead>
          <tr>
            <th>รายการ</th>
            <th>${esc(state.dorm.A.name)}</th>
            <th>${esc(state.dorm.B.name)}</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>ค่าห้อง</td><td>${fmt(ca.rent)} ฿</td><td>${fmt(cb.rent)} ฿</td></tr>
          <tr><td>ค่าไฟ</td><td>${fmt(ca.elec)} ฿</td><td>${fmt(cb.elec)} ฿</td></tr>
          <tr><td>ค่าน้ำ</td><td>${fmt(ca.water)} ฿</td><td>${fmt(cb.water)} ฿</td></tr>
          <tr><td>ค่าเน็ต</td><td>${fmt(ca.internet)} ฿</td><td>${fmt(cb.internet)} ฿</td></tr>
          <tr><td>หารกี่คน</td><td>${ca.split} คน</td><td>${cb.split} คน</td></tr>
          <tr><td>เฉลี่ยต่อคน/เดือน</td><td>${fmt(ca.perPerson)} ฿</td><td>${fmt(cb.perPerson)} ฿</td></tr>
        </tbody>
      </table>
    `;
  }

  function renderDorm() {
    const panel = document.getElementById('tab-dorm');
    const key = state.dorm.active;
    const otherKey = key === 'A' ? 'B' : 'A';
    const d = state.dorm[key];
    const ca = calcDorm(state.dorm.A);
    const cb = calcDorm(state.dorm.B);
    const estUnits = calcAcUnits(d);

    panel.innerHTML = `
      <div class="segmented">
        <button type="button" class="seg-btn ${key === 'A' ? 'active' : ''}" data-dorm-tab="A">${esc(state.dorm.A.name)} · ${fmt(ca.perPerson)} ฿</button>
        <button type="button" class="seg-btn ${key === 'B' ? 'active' : ''}" data-dorm-tab="B">${esc(state.dorm.B.name)} · ${fmt(cb.perPerson)} ฿</button>
      </div>

      <div class="hero-card" id="dormHero"></div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">รายละเอียด ${esc(d.name)}</h2>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btnRenameDorm">เปลี่ยนชื่อ</button>
            <button type="button" class="btn btn-sm" id="btnCopyDorm">ลอกไป ${esc(state.dorm[otherKey].name)}</button>
          </div>
        </div>

        <div class="field-group">
          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">ค่าห้อง</span>
              <span class="num-inline">
                <input type="number" class="num-input" id="dRentNum" min="0" max="50000" step="100" value="${d.rent}">
                <span class="num-unit">฿</span>
              </span>
            </div>
            <input type="range" id="dRentRange" min="0" max="15000" step="100" value="${clamp(d.rent, 0, 15000)}">
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">หอคิดไฟหน่วยละ</span>
              <span class="num-inline">
                <input type="number" class="num-input small" id="dElecRateNum" min="0" max="20" step="0.5" value="${d.elecRate}">
                <span class="num-unit">฿</span>
              </span>
            </div>
            <input type="range" id="dElecRateRange" min="0" max="15" step="0.5" value="${clamp(d.elecRate, 0, 15)}">
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">ใช้ไฟกี่หน่วย <span class="slider-sub" id="dElecCostSub">(${fmt(d.elecRate * d.elecUnits)} ฿)</span></span>
              <span class="num-inline">
                <input type="number" class="num-input small" id="dElecUnitsNum" min="0" max="1000" step="1" value="${d.elecUnits}">
                <span class="num-unit">หน่วย</span>
              </span>
            </div>
            <input type="range" id="dElecUnitsRange" min="0" max="500" step="1" value="${clamp(d.elecUnits, 0, 500)}">
          </div>

          <details class="details-box" id="acDetailsBox" ${uiOpen.ac ? 'open' : ''}>
            <summary class="details-summary">
              <span>ไม่รู้ว่ากี่หน่วย? คิดจากแอร์ให้</span>
              <span class="badge primary" id="acEstBadge">${estUnits} หน่วย</span>
            </summary>
            <div class="details-content">
              <div class="segmented">
                <button type="button" class="seg-btn ${d.acType === 'inverter' ? 'active' : ''}" data-ac-type="inverter">อินเวอร์เตอร์</button>
                <button type="button" class="seg-btn ${d.acType === 'standard' ? 'active' : ''}" data-ac-type="standard">แอร์ธรรมดา</button>
                <button type="button" class="seg-btn ${d.acType === 'none' ? 'active' : ''}" data-ac-type="none">ไม่มีแอร์</button>
              </div>
              ${d.acType !== 'none' ? `
                <div class="slider-row">
                  <div class="slider-head">
                    <span class="slider-label">เปิดแอร์วันละ</span>
                    <strong id="acHoursLabel">${d.acHours} ชม.</strong>
                  </div>
                  <input type="range" id="acHoursRange" min="0" max="24" step="1" value="${d.acHours}">
                </div>
              ` : ''}
              <div class="slider-row">
                <div class="slider-head">
                  <span class="slider-label">ของอย่างอื่นรวมกัน</span>
                  <strong id="acOtherLabel">${d.otherUnits} หน่วย</strong>
                </div>
                <input type="range" id="acOtherRange" min="5" max="150" step="5" value="${d.otherUnits}">
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="btnApplyAc">ใช้ค่านี้ (${estUnits} หน่วย)</button>
            </div>
          </details>

          <hr class="divider">

          <div class="slider-row">
            <span class="slider-label">ค่าน้ำ</span>
            <div class="segmented">
              <button type="button" class="seg-btn ${d.waterMode === 'unit' ? 'active' : ''}" data-water-mode="unit">ตามหน่วย</button>
              <button type="button" class="seg-btn ${d.waterMode === 'flat' ? 'active' : ''}" data-water-mode="flat">เหมาต่อคน</button>
              <button type="button" class="seg-btn ${d.waterMode === 'included' ? 'active' : ''}" data-water-mode="included">รวมแล้ว</button>
            </div>
          </div>

          ${d.waterMode === 'unit' ? `
            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">น้ำหน่วยละ</span>
                <span class="num-inline">
                  <input type="number" class="num-input small" id="dWaterRateNum" min="0" max="100" step="1" value="${d.waterRate}">
                  <span class="num-unit">฿</span>
                </span>
              </div>
              <input type="range" id="dWaterRateRange" min="0" max="50" step="1" value="${clamp(d.waterRate, 0, 50)}">
            </div>
            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">ใช้น้ำกี่หน่วย <span class="slider-sub" id="dWaterCostSub">(${fmt(d.waterRate * d.waterUnits)} ฿)</span></span>
                <span class="num-inline">
                  <input type="number" class="num-input small" id="dWaterUnitsNum" min="0" max="100" step="1" value="${d.waterUnits}">
                  <span class="num-unit">หน่วย</span>
                </span>
              </div>
              <input type="range" id="dWaterUnitsRange" min="0" max="30" step="1" value="${clamp(d.waterUnits, 0, 30)}">
            </div>
          ` : d.waterMode === 'flat' ? `
            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">เหมาค่าน้ำคนละ</span>
                <span class="num-inline">
                  <input type="number" class="num-input small" id="dWaterFlatNum" min="0" max="1000" step="10" value="${d.waterFlat}">
                  <span class="num-unit">฿</span>
                </span>
              </div>
              <input type="range" id="dWaterFlatRange" min="0" max="500" step="10" value="${clamp(d.waterFlat, 0, 500)}">
            </div>
          ` : ''}

          <hr class="divider">

          <div class="slider-row">
            <div class="slider-head">
              <span class="slider-label">ค่าเน็ตหอ</span>
              <span class="num-inline">
                <input type="number" class="num-input" id="dNetNum" min="0" max="5000" step="50" value="${d.internet}">
                <span class="num-unit">฿</span>
              </span>
            </div>
            <input type="range" id="dNetRange" min="0" max="1000" step="50" value="${clamp(d.internet, 0, 1000)}">
          </div>

          <div class="toggle-row">
            <span class="slider-label">หารกี่คน</span>
            <div class="stepper">
              <button type="button" id="dSplitMinus">−</button>
              <span id="dSplitVal">${d.split} คน</span>
              <button type="button" id="dSplitPlus">+</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">เทียบ ${esc(state.dorm.A.name)} vs ${esc(state.dorm.B.name)}</h2>
        </div>
        <div id="dormCompareTable"></div>
      </div>
    `;

    renderDormHero();
    renderDormCompareTable();
    bindDormEvents();
  }

  function bindDormEvents() {
    const key = state.dorm.active;
    const otherKey = key === 'A' ? 'B' : 'A';
    const d = state.dorm[key];

    const refresh = () => {
      saveState();
      renderDormHero();
      renderDormCompareTable();
      const elecSub = document.getElementById('dElecCostSub');
      if (elecSub) elecSub.textContent = `(${fmt(d.elecRate * d.elecUnits)} ฿)`;
      const waterSub = document.getElementById('dWaterCostSub');
      if (waterSub) waterSub.textContent = `(${fmt(d.waterRate * d.waterUnits)} ฿)`;
      const tabA = document.querySelector('[data-dorm-tab="A"]');
      const tabB = document.querySelector('[data-dorm-tab="B"]');
      if (tabA) tabA.textContent = `${state.dorm.A.name} · ${fmt(calcDorm(state.dorm.A).perPerson)} ฿`;
      if (tabB) tabB.textContent = `${state.dorm.B.name} · ${fmt(calcDorm(state.dorm.B).perPerson)} ฿`;
    };

    document.querySelectorAll('[data-dorm-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        state.dorm.active = b.dataset.dormTab;
        saveState();
        renderDorm();
      });
    });

    const syncPair = (rangeId, numId, field) => {
      const range = document.getElementById(rangeId);
      const num = document.getElementById(numId);
      const setVal = (val) => {
        d[field] = Math.max(0, Number(val) || 0);
        if (range) range.value = clamp(d[field], Number(range.min), Number(range.max));
        if (num) num.value = d[field];
        refresh();
      };
      range?.addEventListener('input', (e) => setVal(e.target.value));
      num?.addEventListener('input', (e) => setVal(e.target.value));
    };

    syncPair('dRentRange', 'dRentNum', 'rent');
    syncPair('dElecRateRange', 'dElecRateNum', 'elecRate');
    syncPair('dElecUnitsRange', 'dElecUnitsNum', 'elecUnits');
    syncPair('dWaterRateRange', 'dWaterRateNum', 'waterRate');
    syncPair('dWaterUnitsRange', 'dWaterUnitsNum', 'waterUnits');
    syncPair('dWaterFlatRange', 'dWaterFlatNum', 'waterFlat');
    syncPair('dNetRange', 'dNetNum', 'internet');

    document.getElementById('acDetailsBox')?.addEventListener('toggle', (e) => {
      uiOpen.ac = e.target.open;
    });

    document.querySelectorAll('[data-ac-type]').forEach((b) => {
      b.addEventListener('click', () => {
        d.acType = b.dataset.acType;
        saveState();
        renderDorm();
      });
    });

    const updateAcPreview = () => {
      const est = calcAcUnits(d);
      const badge = document.getElementById('acEstBadge');
      const btn = document.getElementById('btnApplyAc');
      if (badge) badge.textContent = `${est} หน่วย`;
      if (btn) btn.textContent = `ใช้ค่านี้ (${est} หน่วย)`;
    };

    document.getElementById('acHoursRange')?.addEventListener('input', (e) => {
      d.acHours = Number(e.target.value) || 0;
      const lbl = document.getElementById('acHoursLabel');
      if (lbl) lbl.textContent = `${d.acHours} ชม.`;
      updateAcPreview();
      saveState();
    });

    document.getElementById('acOtherRange')?.addEventListener('input', (e) => {
      d.otherUnits = Number(e.target.value) || 0;
      const lbl = document.getElementById('acOtherLabel');
      if (lbl) lbl.textContent = `${d.otherUnits} หน่วย`;
      updateAcPreview();
      saveState();
    });

    document.getElementById('btnApplyAc')?.addEventListener('click', () => {
      d.elecUnits = calcAcUnits(d);
      saveState();
      renderDorm();
      showToast(`ตั้งค่าไฟเป็น ${d.elecUnits} หน่วยแล้ว`);
    });

    document.querySelectorAll('[data-water-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        d.waterMode = b.dataset.waterMode;
        saveState();
        renderDorm();
      });
    });

    document.getElementById('dSplitMinus')?.addEventListener('click', () => {
      d.split = Math.max(1, d.split - 1);
      const v = document.getElementById('dSplitVal');
      if (v) v.textContent = `${d.split} คน`;
      refresh();
    });

    document.getElementById('dSplitPlus')?.addEventListener('click', () => {
      d.split = Math.min(10, d.split + 1);
      const v = document.getElementById('dSplitVal');
      if (v) v.textContent = `${d.split} คน`;
      refresh();
    });

    document.getElementById('btnRenameDorm')?.addEventListener('click', () => {
      openModal('เปลี่ยนชื่อหอ', `
        <div class="form-field">
          <label>ชื่อหอ</label>
          <input class="input" id="renameDormInput" value="${esc(d.name)}">
        </div>
        <button type="button" class="btn btn-primary btn-block" id="renameDormSave">ตกลง</button>
      `, (body) => {
        body.querySelector('#renameDormSave').addEventListener('click', () => {
          const val = body.querySelector('#renameDormInput').value.trim();
          if (!val) return;
          d.name = val;
          saveState();
          closeModal();
          renderDorm();
        });
      });
    });

    document.getElementById('btnCopyDorm')?.addEventListener('click', () => {
      lastDormUndo = { targetKey: otherKey, prev: JSON.parse(JSON.stringify(state.dorm[otherKey])) };
      const keptName = state.dorm[otherKey].name;
      state.dorm[otherKey] = { ...JSON.parse(JSON.stringify(d)), name: keptName };
      state.dorm.active = otherKey;
      saveState();
      renderDorm();
      showToast(`ลอกตัวเลขมาที่ ${keptName} แล้ว`, 'เอากลับมา', () => {
        if (lastDormUndo) {
          state.dorm[lastDormUndo.targetKey] = lastDormUndo.prev;
          lastDormUndo = null;
          saveState();
          renderDorm();
        }
      });
    });
  }

  // ======================== RENDER GRADE TAB ========================
  function gradePillClass(letter) {
    if (letter === 'A' || letter === 'B+') return 'high';
    if (letter === 'B' || letter === 'C+') return 'mid';
    if (letter === 'F' || letter === 'D' || letter === 'D+') return 'low';
    return '';
  }

  function renderGradeHero() {
    const el = document.getElementById('gradeHero');
    if (!el) return;
    const sum = calcGradeSummary();
    const target = Number(state.grade.targetGPA) || 0;
    const diff = target - sum.gpa;
    const cls = diff <= 0 ? 'ok' : (diff <= 0.35 ? 'warn' : 'bad');

    el.innerHTML = `
      <div class="hero-top">
        <div>
          <div class="hero-label">GPA เทอมนี้</div>
          <div class="hero-value ${cls}">${sum.gpa.toFixed(2)}</div>
        </div>
        <span class="badge ${cls}">${diff <= 0 ? 'ถึงเป้าแล้ว!' : `ขาดอีก ${diff.toFixed(2)}`}</span>
      </div>
      <div class="hero-meta">
        <span>เป้า <strong>${target.toFixed(2)}</strong></span>
        <span>รวม <strong>${sum.totalCredits} หน่วยกิต</strong></span>
        ${sum.hasGPAX ? `<span>GPAX ใหม่ <strong>${sum.gpax.toFixed(2)}</strong></span>` : ''}
      </div>
    `;
  }

  function renderGrade() {
    const panel = document.getElementById('tab-grade');
    const g = state.grade;
    const att = g.attendance;
    const maxAbsent = Math.floor((Number(att.totalClasses) || 0) * ((Number(att.maxAbsentPct) || 0) / 100));
    const remainAbsent = maxAbsent - (Number(att.absentNow) || 0);
    const fullSum = calcGradeSummary();
    const dropSum = calcGradeSummary(g.dropCourseId);
    const dropCourse = g.courses.find((c) => c.id === g.dropCourseId);

    panel.innerHTML = `
      <div class="hero-card" id="gradeHero"></div>

      <div class="card">
        <div class="slider-row">
          <div class="slider-head">
            <span class="slider-label">เป้าเทอมนี้</span>
            <span class="num-inline">
              <input type="number" class="num-input small" id="gTargetNum" min="0" max="4" step="0.05" value="${Number(g.targetGPA).toFixed(2)}">
              <span class="num-unit">GPA</span>
            </span>
          </div>
          <input type="range" id="gTargetRange" min="2" max="4" step="0.05" value="${clamp(g.targetGPA, 2, 4)}">
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">รายวิชา (${g.courses.length} วิชา)</h2>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btnGradeScale">เกณฑ์ตัดเกรด</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnAddCourse">+ เพิ่มวิชา</button>
          </div>
        </div>
        <div class="item-list">
          ${g.courses.map((c) => {
            const res = calcCourse(c, g.scale);
            const open = g.expandedId === c.id;
            const reqText = res.reqFinalPct <= 0
              ? `ได้ ${c.targetGrade} แน่นอนแล้ว`
              : res.reqFinalPct > 100
                ? `ต้องได้ ${Math.ceil(res.reqFinalPct)}% (เกิน 100% แล้ว)`
                : `ปลายภาคต้องได้ ${Math.ceil(res.reqFinalPct)}%`;
            return `
              <div class="course-card" data-course-id="${c.id}">
                <button type="button" class="course-header" data-toggle-course="${c.id}">
                  <div class="course-title-row">
                    <span class="grade-pill ${gradePillClass(res.letter)}" id="cpill_${c.id}">${res.letter}</span>
                    <div>
                      <div style="font-weight:600;font-size:0.94rem">${esc(c.name)}</div>
                      <div class="slider-sub" id="csub_${c.id}">${c.credits} หน่วยกิต · รวม ${res.total.toFixed(1)}%</div>
                    </div>
                  </div>
                  <span style="color:var(--text-light);font-size:0.9rem">${open ? '▲' : '▼'}</span>
                </button>
                ${open ? `
                  <div class="course-body">
                    <div class="slider-row">
                      <div class="slider-head">
                        <span class="slider-label">คะแนนเก็บ</span>
                        <span class="num-inline">
                          <input type="number" class="num-input small" data-c-work-num="${c.id}" min="0" max="${res.wWork}" step="0.5" value="${res.work}">
                          <span class="num-unit">/ ${res.wWork}</span>
                        </span>
                      </div>
                      <input type="range" data-c-work="${c.id}" min="0" max="${res.wWork}" step="0.5" value="${res.work}">
                    </div>

                    <div class="slider-row">
                      <div class="slider-head">
                        <span class="slider-label">กลางภาค</span>
                        <span class="num-inline">
                          <input type="number" class="num-input small" data-c-mid-num="${c.id}" min="0" max="${res.wMid}" step="0.5" value="${res.mid}">
                          <span class="num-unit">/ ${res.wMid}</span>
                        </span>
                      </div>
                      <input type="range" data-c-mid="${c.id}" min="0" max="${res.wMid}" step="0.5" value="${res.mid}">
                    </div>

                    <div class="slider-row">
                      <div class="slider-head">
                        <span class="slider-label">ปลายภาค (${res.finalScore.toFixed(1)} / ${res.wFinal})</span>
                        <span class="num-inline">
                          <input type="number" class="num-input small" data-c-final-num="${c.id}" min="0" max="100" step="1" value="${Math.round(res.finalPct)}">
                          <span class="num-unit">%</span>
                        </span>
                      </div>
                      <input type="range" data-c-final="${c.id}" min="0" max="100" step="1" value="${Math.round(res.finalPct)}">
                    </div>

                    <div class="divider"></div>

                    <div>
                      <div class="slider-sub" style="margin-bottom:6px" id="creq_${c.id}">อยากได้ <strong>${c.targetGrade}</strong>: ${reqText}</div>
                      <div class="pill-row">
                        ${['A', 'B+', 'B', 'C+', 'C', 'D+', 'D'].map((gr) => `
                          <button type="button" class="pill-btn ${c.targetGrade === gr ? 'active' : ''}" data-c-target="${c.id}" data-gr="${gr}">${gr}</button>
                        `).join('')}
                      </div>
                    </div>

                    <div class="btn-row" style="justify-content:flex-end">
                      <button type="button" class="btn btn-sm" data-edit-course="${c.id}">แก้วิชา</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-course="${c.id}">ลบวิชา</button>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">เกรดสะสมก่อนเทอมนี้ (GPAX)</h2>
            <div class="card-subtitle">กรอกแล้วจะคำนวณ GPAX หลังจบเทอมนี้ให้</div>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>หน่วยกิตที่ผ่านแล้ว</label>
            <input class="input" id="gPrevCredits" type="number" min="0" step="1" placeholder="เช่น 45" value="${esc(g.prevCredits)}">
          </div>
          <div class="form-field">
            <label>GPAX เดิม</label>
            <input class="input" id="gPrevGPAX" type="number" min="0" max="4" step="0.01" placeholder="เช่น 3.20" value="${esc(g.prevGPAX)}">
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title" style="margin-bottom:12px">เครื่องมือช่วยตัดสินใจ</h2>
        <div class="field-group">
          <details class="details-box" id="attDetailsBox" ${uiOpen.att ? 'open' : ''}>
            <summary class="details-summary">
              <span>ขาดเรียนได้อีกกี่ครั้ง</span>
              <span class="badge ${remainAbsent >= 1 ? 'ok' : (remainAbsent === 0 ? 'warn' : 'bad')}">${remainAbsent >= 0 ? `เหลือ ${remainAbsent} ครั้ง` : `เกินแล้ว ${Math.abs(remainAbsent)} ครั้ง`}</span>
            </summary>
            <div class="details-content">
              <div class="form-grid">
                <div class="form-field">
                  <label>จำนวนคาบทั้งเทอม</label>
                  <input class="input" id="attTotal" type="number" min="1" value="${att.totalClasses}">
                </div>
                <div class="form-field">
                  <label>ขาดได้ไม่เกิน (%)</label>
                  <input class="input" id="attMaxPct" type="number" min="1" max="100" value="${att.maxAbsentPct}">
                </div>
                <div class="form-field full">
                  <label>ขาดไปแล้ว (ครั้ง)</label>
                  <input class="input" id="attNow" type="number" min="0" value="${att.absentNow}">
                </div>
              </div>
              <div class="slider-sub">ขาดได้ทั้งหมด <strong>${maxAbsent}</strong> ครั้ง · ตอนนี้ <strong>${remainAbsent >= 0 ? `ขาดได้อีก ${remainAbsent} ครั้ง` : `หมดสิทธิ์สอบแล้ว (เกิน ${Math.abs(remainAbsent)} ครั้ง)`}</strong></div>
            </div>
          </details>

          <details class="details-box" id="dropDetailsBox" ${uiOpen.drop ? 'open' : ''}>
            <summary class="details-summary">
              <span>ดรอปดีไหม? เทียบเกรดให้</span>
              <span class="badge primary">${dropSum.gpa.toFixed(2)}</span>
            </summary>
            <div class="details-content">
              <div class="form-field">
                <label>เลือกวิชาที่คิดจะดรอป</label>
                <select class="input" id="dropSelect">
                  ${g.courses.map((c) => `<option value="${c.id}" ${c.id === g.dropCourseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              ${dropCourse ? `
                <div class="slider-sub">
                  ไม่ดรอป: GPA <strong>${fullSum.gpa.toFixed(2)}</strong> (${fullSum.totalCredits} หน่วยกิต)<br>
                  ถ้าดรอป ${esc(dropCourse.name)}: GPA <strong>${dropSum.gpa.toFixed(2)}</strong> (${dropSum.totalCredits} หน่วยกิต)
                  — <strong>${dropSum.gpa > fullSum.gpa ? `เพิ่มขึ้น +${(dropSum.gpa - fullSum.gpa).toFixed(2)}` : dropSum.gpa < fullSum.gpa ? `ลดลง ${(dropSum.gpa - fullSum.gpa).toFixed(2)}` : 'เท่าเดิม'}</strong>
                </div>
              ` : ''}
            </div>
          </details>
        </div>
      </div>
    `;

    renderGradeHero();
    bindGradeEvents();
  }

  function bindGradeEvents() {
    const g = state.grade;

    const updateTarget = (v) => {
      g.targetGPA = clamp(v, 0, 4);
      const r = document.getElementById('gTargetRange');
      const n = document.getElementById('gTargetNum');
      if (r) r.value = clamp(g.targetGPA, 2, 4);
      if (n) n.value = Number(g.targetGPA).toFixed(2);
      saveState();
      renderGradeHero();
    };
    document.getElementById('gTargetRange')?.addEventListener('input', (e) => updateTarget(e.target.value));
    document.getElementById('gTargetNum')?.addEventListener('change', (e) => updateTarget(e.target.value));

    document.querySelectorAll('[data-toggle-course]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.toggleCourse;
        g.expandedId = g.expandedId === id ? null : id;
        saveState();
        renderGrade();
      });
    });

    const refreshCourseUI = (c) => {
      const res = calcCourse(c, g.scale);
      const pill = document.getElementById(`cpill_${c.id}`);
      if (pill) {
        pill.textContent = res.letter;
        pill.className = `grade-pill ${gradePillClass(res.letter)}`;
      }
      const sub = document.getElementById(`csub_${c.id}`);
      if (sub) sub.textContent = `${c.credits} หน่วยกิต · รวม ${res.total.toFixed(1)}%`;
      const req = document.getElementById(`creq_${c.id}`);
      if (req) {
        const reqText = res.reqFinalPct <= 0
          ? `ได้ ${c.targetGrade} แน่นอนแล้ว`
          : res.reqFinalPct > 100
            ? `ต้องได้ ${Math.ceil(res.reqFinalPct)}% (เกิน 100% แล้ว)`
            : `ปลายภาคต้องได้ ${Math.ceil(res.reqFinalPct)}%`;
        req.innerHTML = `อยากได้ <strong>${c.targetGrade}</strong>: ${reqText}`;
      }
      saveState();
      renderGradeHero();
    };

    const bindCourseField = (rangeSel, numSel, field) => {
      document.querySelectorAll(rangeSel).forEach((el) => {
        el.addEventListener('input', (e) => {
          const id = e.target.getAttribute(rangeSel.slice(1, -1));
          const c = g.courses.find((x) => x.id === id);
          if (!c) return;
          c[field] = Number(e.target.value) || 0;
          const num = document.querySelector(`[${numSel.slice(1, -1)}="${id}"]`);
          if (num) num.value = field === 'finalPct' ? Math.round(c[field]) : c[field];
          refreshCourseUI(c);
        });
      });
      document.querySelectorAll(numSel).forEach((el) => {
        el.addEventListener('input', (e) => {
          const id = e.target.getAttribute(numSel.slice(1, -1));
          const c = g.courses.find((x) => x.id === id);
          if (!c) return;
          c[field] = Math.max(0, Number(e.target.value) || 0);
          const range = document.querySelector(`[${rangeSel.slice(1, -1)}="${id}"]`);
          if (range) range.value = clamp(c[field], Number(range.min), Number(range.max));
          refreshCourseUI(c);
        });
      });
    };

    bindCourseField('[data-c-work]', '[data-c-work-num]', 'work');
    bindCourseField('[data-c-mid]', '[data-c-mid-num]', 'mid');
    bindCourseField('[data-c-final]', '[data-c-final-num]', 'finalPct');

    document.querySelectorAll('[data-c-target]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = g.courses.find((x) => x.id === b.dataset.cTarget);
        if (!c) return;
        c.targetGrade = b.dataset.gr;
        b.parentElement.querySelectorAll('.pill-btn').forEach((x) => x.classList.toggle('active', x === b));
        refreshCourseUI(c);
      });
    });

    document.querySelectorAll('[data-del-course]').forEach((b) => {
      b.addEventListener('click', () => {
        g.courses = g.courses.filter((x) => x.id !== b.dataset.delCourse);
        if (g.expandedId === b.dataset.delCourse) g.expandedId = g.courses[0]?.id || null;
        if (g.dropCourseId === b.dataset.delCourse) g.dropCourseId = g.courses[0]?.id || null;
        saveState();
        renderGrade();
      });
    });

    document.querySelectorAll('[data-edit-course]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = g.courses.find((x) => x.id === b.dataset.editCourse);
        if (!c) return;
        openModal('แก้ไขรายวิชา', `
          <div class="form-field">
            <label>ชื่อวิชา</label>
            <input class="input" id="ecName" value="${esc(c.name)}">
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label>หน่วยกิต</label>
              <input class="input" id="ecCredits" type="number" min="1" max="12" value="${c.credits}">
            </div>
            <div class="form-field">
              <label>คะแนนเก็บเต็ม</label>
              <input class="input" id="ecWork" type="number" min="0" max="100" value="${c.wWork}">
            </div>
            <div class="form-field">
              <label>กลางภาคเต็ม</label>
              <input class="input" id="ecMid" type="number" min="0" max="100" value="${c.wMid}">
            </div>
            <div class="form-field">
              <label>ปลายภาคเต็ม</label>
              <input class="input" id="ecFinal" type="number" min="0" max="100" value="${c.wFinal}">
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="ecSave">บันทึก</button>
        `, (body) => {
          body.querySelector('#ecSave').addEventListener('click', () => {
            c.name = body.querySelector('#ecName').value.trim() || c.name;
            c.credits = Math.max(1, Number(body.querySelector('#ecCredits').value) || 3);
            c.wWork = Math.max(0, Number(body.querySelector('#ecWork').value) || 0);
            c.wMid = Math.max(0, Number(body.querySelector('#ecMid').value) || 0);
            c.wFinal = Math.max(0, Number(body.querySelector('#ecFinal').value) || 0);
            c.work = clamp(c.work, 0, c.wWork);
            c.mid = clamp(c.mid, 0, c.wMid);
            saveState();
            closeModal();
            renderGrade();
          });
        });
      });
    });

    document.getElementById('btnAddCourse')?.addEventListener('click', () => {
      openModal('เพิ่มรายวิชา', `
        <div class="form-field">
          <label>ชื่อวิชา</label>
          <input class="input" id="ncName" placeholder="เช่น แคลคูลัส 1">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>หน่วยกิต</label>
            <input class="input" id="ncCredits" type="number" min="1" max="12" value="3">
          </div>
          <div class="form-field">
            <label>คะแนนเก็บเต็ม</label>
            <input class="input" id="ncWork" type="number" min="0" max="100" value="30">
          </div>
          <div class="form-field">
            <label>กลางภาคเต็ม</label>
            <input class="input" id="ncMid" type="number" min="0" max="100" value="30">
          </div>
          <div class="form-field">
            <label>ปลายภาคเต็ม</label>
            <input class="input" id="ncFinal" type="number" min="0" max="100" value="40">
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="ncSave">เพิ่มวิชา</button>
      `, (body) => {
        body.querySelector('#ncSave').addEventListener('click', () => {
          const name = body.querySelector('#ncName').value.trim();
          if (!name) return;
          const id = uid('course');
          const wWork = Number(body.querySelector('#ncWork').value) || 30;
          const wMid = Number(body.querySelector('#ncMid').value) || 30;
          const wFinal = Number(body.querySelector('#ncFinal').value) || 40;
          g.courses.push({
            id, name,
            credits: Math.max(1, Number(body.querySelector('#ncCredits').value) || 3),
            wWork, wMid, wFinal,
            work: Math.round(wWork * 0.75), mid: Math.round(wMid * 0.7), finalPct: 70, targetGrade: 'A'
          });
          g.expandedId = id;
          saveState();
          closeModal();
          renderGrade();
        });
      });
    });

    document.getElementById('btnGradeScale')?.addEventListener('click', () => {
      openModal('เกณฑ์ตัดเกรด (%)', `
        <div class="form-grid">
          ${['A', 'B+', 'B', 'C+', 'C', 'D+', 'D'].map((gr) => `
            <div class="form-field">
              <label>${gr} เริ่มที่ (%)</label>
              <input class="input" data-scale-in="${gr}" type="number" min="0" max="100" value="${g.scale[gr]}">
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn btn-primary btn-block" id="scaleSave">บันทึกเกณฑ์</button>
      `, (body) => {
        body.querySelector('#scaleSave').addEventListener('click', () => {
          body.querySelectorAll('[data-scale-in]').forEach((inp) => {
            g.scale[inp.dataset.scaleIn] = clamp(inp.value, 0, 100);
          });
          saveState();
          closeModal();
          renderGrade();
        });
      });
    });

    document.getElementById('gPrevCredits')?.addEventListener('input', (e) => {
      g.prevCredits = e.target.value;
      saveState();
      renderGradeHero();
    });
    document.getElementById('gPrevGPAX')?.addEventListener('input', (e) => {
      g.prevGPAX = e.target.value;
      saveState();
      renderGradeHero();
    });

    document.getElementById('attDetailsBox')?.addEventListener('toggle', (e) => {
      uiOpen.att = e.target.open;
    });
    document.getElementById('dropDetailsBox')?.addEventListener('toggle', (e) => {
      uiOpen.drop = e.target.open;
    });

    ['attTotal', 'attMaxPct', 'attNow'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        if (id === 'attTotal') g.attendance.totalClasses = Math.max(1, Number(e.target.value) || 1);
        if (id === 'attMaxPct') g.attendance.maxAbsentPct = clamp(e.target.value, 1, 100);
        if (id === 'attNow') g.attendance.absentNow = Math.max(0, Number(e.target.value) || 0);
        saveState();
        renderGrade();
      });
    });

    document.getElementById('dropSelect')?.addEventListener('change', (e) => {
      g.dropCourseId = e.target.value;
      saveState();
      renderGrade();
    });
  }

  // ======================== RENDER WISH TAB ========================
  function wishDaysLeft(item) {
    const missing = Math.max(0, (Number(item.price) || 0) - (Number(item.saved) || 0));
    if (missing <= 0) return 0;
    const rate = Number(item.dailySave) || 0;
    if (rate <= 0) return null;
    return Math.ceil(missing / rate);
  }

  function renderWishHero(item) {
    const el = document.getElementById('wishHero');
    if (!el || !item) return;
    const missing = Math.max(0, (Number(item.price) || 0) - (Number(item.saved) || 0));
    const days = wishDaysLeft(item);
    const pct = item.price > 0 ? Math.min(100, Math.round((item.saved / item.price) * 100)) : 0;

    el.innerHTML = `
      <div class="hero-top">
        <div>
          <div class="hero-label">${esc(item.name)} · ${esc(item.category)}</div>
          <div class="hero-value ${missing === 0 ? 'ok' : ''}">${
            item.bought ? 'ซื้อแล้ว!' : missing === 0 ? 'เก็บครบแล้ว!' : days === null ? 'ยังไม่ได้ตั้งยอดเก็บ' : `ได้วันที่ ${addDaysDate(days)}`
          }</div>
        </div>
        <span class="badge ${missing === 0 ? 'ok' : 'primary'}">${pct}%</span>
      </div>
      <div class="hero-meta">
        <span>ขาดอีก <strong>${fmt(missing)} ฿</strong></span>
        ${days !== null && missing > 0 ? `<span>อีก <strong>${days} วัน</strong></span>` : ''}
        <span>ราคา <strong>${fmt(item.price)} ฿</strong></span>
      </div>
      <div class="survival-wrap">
        <div style="height:10px;background:var(--block-empty);border-radius:999px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${missing === 0 ? '#22c55e' : 'var(--primary)'};border-radius:999px"></div>
        </div>
      </div>
    `;
  }

  function renderWish() {
    const panel = document.getElementById('tab-wish');
    const w = state.wish;
    let selected = w.items.find((x) => x.id === w.selectedId) || w.items[0];
    if (selected) w.selectedId = selected.id;

    const activeItems = w.items.filter((x) => !x.bought);
    const totalDaily = activeItems.reduce((s, x) => s + Math.max(0, Number(x.dailySave) || 0), 0);
    const filtered = w.filter === 'ทั้งหมด' ? w.items : w.items.filter((x) => x.category === w.filter);
    const cartMissing = activeItems.reduce((s, x) => s + Math.max(0, x.price - x.saved), 0);
    const cartPrice = activeItems.reduce((s, x) => s + (Number(x.price) || 0), 0);

    const rateMult = w.rateUnit === 'day' ? 1 : w.rateUnit === 'month' ? 30 : 365;
    const rateLabel = w.rateUnit === 'day' ? 'เก็บวันละ' : w.rateUnit === 'month' ? 'เก็บเดือนละ' : 'เก็บปีละ';
    const rateVal = selected ? Math.round((Number(selected.dailySave) || 0) * rateMult) : 0;
    const rateMax = w.rateUnit === 'day' ? 500 : w.rateUnit === 'month' ? 15000 : 100000;
    const selDays = selected ? (wishDaysLeft(selected) ?? 60) : 60;

    // Cross-tab suggestions from month expenses
    const suggestions = selected && !selected.bought && (selected.price - selected.saved) > 0
      ? [...state.month.expenses]
          .filter((e) => !e.essential && dailyFromItem(e) >= 5)
          .map((e) => {
            const cutDaily = dailyFromItem(e) * 0.5;
            const curDays = wishDaysLeft(selected);
            const newDays = Math.ceil((selected.price - selected.saved) / ((selected.dailySave || 0) + cutDaily));
            const faster = curDays ? Math.max(0, curDays - newDays) : 0;
            return { id: e.id, name: e.name, cycle: e.cycle, cutAmt: Math.round(e.amount * 0.5), cutDaily, faster };
          })
          .sort((a, b) => b.cutDaily - a.cutDaily)
          .slice(0, 3)
      : [];

    panel.innerHTML = `
      <div class="chip-strip">
        <button type="button" class="chip" id="btnAddWish">+ เพิ่มของที่อยากได้</button>
        ${w.items.map((x) => `
          <button type="button" class="chip ${selected && x.id === selected.id ? 'active' : ''}" data-sel-wish="${x.id}">${esc(x.name)}</button>
        `).join('')}
      </div>

      ${selected ? `
        <div class="hero-card" id="wishHero"></div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${esc(selected.name)}</h2>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" id="btnEditWish">แก้ชื่อ/หมวด</button>
              <button type="button" class="btn btn-sm" id="btnToggleBought">${selected.bought ? 'ยังไม่ได้ซื้อ' : 'ซื้อแล้ว'}</button>
              <button type="button" class="btn btn-danger btn-sm" id="btnDelWish">ลบ</button>
            </div>
          </div>

          <div class="field-group">
            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">ราคา</span>
                <span class="num-inline">
                  <input type="number" class="num-input" id="wPriceNum" min="1" max="500000" step="100" value="${selected.price}">
                  <span class="num-unit">฿</span>
                </span>
              </div>
              <input type="range" id="wPriceRange" min="100" max="50000" step="100" value="${clamp(selected.price, 100, 50000)}">
            </div>

            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">เก็บไว้แล้ว</span>
                <span class="num-inline">
                  <input type="number" class="num-input" id="wSavedNum" min="0" max="${selected.price}" step="50" value="${selected.saved}">
                  <span class="num-unit">฿</span>
                </span>
              </div>
              <input type="range" id="wSavedRange" min="0" max="${Math.max(100, selected.price)}" step="50" value="${clamp(selected.saved, 0, selected.price)}">
            </div>

            <hr class="divider">

            <div class="segmented">
              <button type="button" class="seg-btn ${w.rateUnit === 'day' ? 'active' : ''}" data-rate-unit="day">วัน</button>
              <button type="button" class="seg-btn ${w.rateUnit === 'month' ? 'active' : ''}" data-rate-unit="month">เดือน</button>
              <button type="button" class="seg-btn ${w.rateUnit === 'year' ? 'active' : ''}" data-rate-unit="year">ปี</button>
            </div>

            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">${rateLabel}</span>
                <span class="num-inline">
                  <input type="number" class="num-input" id="wRateNum" min="0" max="500000" step="${w.rateUnit === 'day' ? 5 : 100}" value="${rateVal}">
                  <span class="num-unit">฿</span>
                </span>
              </div>
              <input type="range" id="wRateRange" min="0" max="${rateMax}" step="${w.rateUnit === 'day' ? 5 : 100}" value="${clamp(rateVal, 0, rateMax)}">
            </div>

            <div class="slider-row">
              <div class="slider-head">
                <span class="slider-label">หรืออยากได้ภายใน</span>
                <span class="num-inline">
                  <input type="number" class="num-input small" id="wDaysNum" min="1" max="1000" step="1" value="${selDays}">
                  <span class="num-unit">วัน</span>
                </span>
              </div>
              <input type="range" id="wDaysRange" min="1" max="365" step="1" value="${clamp(selDays, 1, 365)}">
            </div>

            <div class="slider-sub">${activeItems.length} ชิ้นที่ยังเก็บไม่ครบ รวมกันเก็บวันละ <strong>${fmt(totalDaily)} ฿</strong></div>
          </div>
        </div>
      ` : `<div class="card"><div class="empty-text">ยังไม่มีรายการของที่อยากได้ กด "+ เพิ่มของที่อยากได้" ด้านบน</div></div>`}

      ${suggestions.length > 0 ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">เอาเงินจากไหนดี</h2>
              <div class="card-subtitle">เชื่อมจากรายจ่ายหน้าเดือนนี้ (ลดครึ่งหนึ่ง)</div>
            </div>
          </div>
          <div class="item-list">
            ${suggestions.map((s) => `
              <div class="suggestion-item">
                <div>
                  <div style="font-weight:600;font-size:0.9rem">ลด${esc(s.name)} ${cycleLabel(s.cycle)}ละ ${fmt(s.cutAmt)} ฿</div>
                  <div class="slider-sub">ได้คืนวันละ ${fmt(s.cutDaily, 1)} ฿${s.faster > 0 ? ` · เร็วขึ้น ${s.faster} วัน` : ''}</div>
                </div>
                <button type="button" class="btn btn-sm" data-apply-wish-cut="${s.id}" data-cut-daily="${s.cutDaily}">ใช้</button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ตะกร้า (${activeItems.length} ชิ้นที่ยังไม่ซื้อ)</h2>
            <div class="card-subtitle">ขาดอีก <strong>${fmt(cartMissing)} ฿</strong> · รวม ${fmt(cartPrice)} ฿</div>
          </div>
        </div>
        <div class="pill-row" style="margin-bottom:10px">
          ${['ทั้งหมด', ...WISH_CATEGORIES].map((cat) => `
            <button type="button" class="pill-btn ${w.filter === cat ? 'active' : ''}" data-wish-filter="${cat}">${cat}</button>
          `).join('')}
        </div>
        <div>
          ${filtered.length === 0
            ? `<div class="empty-text">ไม่มีรายการในหมวดนี้</div>`
            : filtered.map((x) => {
              const days = wishDaysLeft(x);
              return `
                <div class="cart-item ${x.bought ? 'bought' : ''}">
                  <div class="cart-info">
                    <span class="cart-name">${esc(x.name)}</span>
                    <span class="cart-meta">${fmt(x.price)} ฿ · ${esc(x.category)}${x.bought ? ' · ซื้อแล้ว' : days === 0 ? ' · เก็บครบแล้ว' : days !== null ? ` · ได้ ${addDaysDate(days)}` : ''}</span>
                  </div>
                  <button type="button" class="btn btn-sm" data-cart-bought="${x.id}">${x.bought ? 'คืน' : 'ซื้อแล้ว'}</button>
                </div>
              `;
            }).join('')
          }
        </div>
      </div>
    `;

    if (selected) renderWishHero(selected);
    bindWishEvents(selected);
  }

  function bindWishEvents(selected) {
    const w = state.wish;
    const rateMult = w.rateUnit === 'day' ? 1 : w.rateUnit === 'month' ? 30 : 365;

    document.querySelectorAll('[data-sel-wish]').forEach((b) => {
      b.addEventListener('click', () => {
        w.selectedId = b.dataset.selWish;
        saveState();
        renderWish();
      });
    });

    document.querySelectorAll('[data-wish-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        w.filter = b.dataset.wishFilter;
        saveState();
        renderWish();
      });
    });

    document.querySelectorAll('[data-rate-unit]').forEach((b) => {
      b.addEventListener('click', () => {
        w.rateUnit = b.dataset.rateUnit;
        saveState();
        renderWish();
      });
    });

    document.querySelectorAll('[data-cart-bought]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = w.items.find((x) => x.id === b.dataset.cartBought);
        if (!it) return;
        it.bought = !it.bought;
        saveState();
        renderWish();
      });
    });

    document.querySelectorAll('[data-apply-wish-cut]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!selected) return;
        const expId = b.dataset.applyWishCut;
        const cutDaily = Number(b.dataset.cutDaily) || 0;
        const exp = state.month.expenses.find((x) => x.id === expId);
        if (exp) exp.amount = Math.round(exp.amount * 0.5);
        selected.dailySave = Math.round((Number(selected.dailySave) || 0) + cutDaily);
        saveState();
        renderWish();
        showToast(`ลดรายจ่ายและเพิ่มยอดเก็บเป็นวันละ ${fmt(selected.dailySave)} ฿ แล้ว`);
      });
    });

    document.getElementById('btnAddWish')?.addEventListener('click', () => {
      openModal('เพิ่มของที่อยากได้', `
        <div class="form-field">
          <label>ชื่อของ</label>
          <input class="input" id="nwName" placeholder="เช่น iPad, กล้องฟิล์ม">
        </div>
        <div class="form-grid">
          <div class="form-field">
            <label>ราคา (฿)</label>
            <input class="input" id="nwPrice" type="number" min="1" value="2000">
          </div>
          <div class="form-field">
            <label>เก็บไว้แล้ว (฿)</label>
            <input class="input" id="nwSaved" type="number" min="0" value="0">
          </div>
        </div>
        <div class="form-field">
          <label>หมวดหมู่</label>
          <select class="input" id="nwCat">
            ${WISH_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="nwSave">เพิ่ม</button>
      `, (body) => {
        body.querySelector('#nwSave').addEventListener('click', () => {
          const name = body.querySelector('#nwName').value.trim();
          if (!name) return;
          const id = uid('w');
          const price = Math.max(1, Number(body.querySelector('#nwPrice').value) || 1000);
          w.items.push({
            id, name, price,
            saved: clamp(body.querySelector('#nwSaved').value, 0, price),
            dailySave: 50,
            category: body.querySelector('#nwCat').value,
            bought: false
          });
          w.selectedId = id;
          saveState();
          closeModal();
          renderWish();
        });
      });
    });

    if (!selected) return;

    const updatePrice = (val) => {
      selected.price = Math.max(1, Number(val) || 1);
      if (selected.saved > selected.price) selected.saved = selected.price;
      const r = document.getElementById('wPriceRange');
      const n = document.getElementById('wPriceNum');
      if (r) r.value = clamp(selected.price, 100, 50000);
      if (n) n.value = selected.price;
      saveState();
      renderWishHero(selected);
    };
    document.getElementById('wPriceRange')?.addEventListener('input', (e) => updatePrice(e.target.value));
    document.getElementById('wPriceNum')?.addEventListener('input', (e) => updatePrice(e.target.value));

    const updateSaved = (val) => {
      selected.saved = clamp(val, 0, selected.price);
      const r = document.getElementById('wSavedRange');
      const n = document.getElementById('wSavedNum');
      if (r) r.value = selected.saved;
      if (n) n.value = selected.saved;
      saveState();
      renderWishHero(selected);
    };
    document.getElementById('wSavedRange')?.addEventListener('input', (e) => updateSaved(e.target.value));
    document.getElementById('wSavedNum')?.addEventListener('input', (e) => updateSaved(e.target.value));

    const updateRate = (val) => {
      const unitAmt = Math.max(0, Number(val) || 0);
      selected.dailySave = unitAmt / rateMult;
      const rr = document.getElementById('wRateRange');
      const rn = document.getElementById('wRateNum');
      if (rr) rr.value = clamp(unitAmt, Number(rr.min), Number(rr.max));
      if (rn) rn.value = Math.round(unitAmt);
      const days = wishDaysLeft(selected) ?? 0;
      const dr = document.getElementById('wDaysRange');
      const dn = document.getElementById('wDaysNum');
      if (days > 0) {
        if (dr) dr.value = clamp(days, 1, 365);
        if (dn) dn.value = days;
      }
      saveState();
      renderWishHero(selected);
    };
    document.getElementById('wRateRange')?.addEventListener('input', (e) => updateRate(e.target.value));
    document.getElementById('wRateNum')?.addEventListener('input', (e) => updateRate(e.target.value));

    const updateDays = (val) => {
      const d = Math.max(1, Math.round(Number(val) || 1));
      const missing = Math.max(0, selected.price - selected.saved);
      selected.dailySave = missing / d;
      const unitAmt = Math.round(selected.dailySave * rateMult);
      const rr = document.getElementById('wRateRange');
      const rn = document.getElementById('wRateNum');
      if (rr) rr.value = clamp(unitAmt, Number(rr.min), Number(rr.max));
      if (rn) rn.value = unitAmt;
      const dr = document.getElementById('wDaysRange');
      const dn = document.getElementById('wDaysNum');
      if (dr) dr.value = clamp(d, 1, 365);
      if (dn) dn.value = d;
      saveState();
      renderWishHero(selected);
    };
    document.getElementById('wDaysRange')?.addEventListener('input', (e) => updateDays(e.target.value));
    document.getElementById('wDaysNum')?.addEventListener('input', (e) => updateDays(e.target.value));

    document.getElementById('btnEditWish')?.addEventListener('click', () => {
      openModal('แก้ไขของที่อยากได้', `
        <div class="form-field">
          <label>ชื่อ</label>
          <input class="input" id="ewName" value="${esc(selected.name)}">
        </div>
        <div class="form-field">
          <label>หมวดหมู่</label>
          <select class="input" id="ewCat">
            ${WISH_CATEGORIES.map((c) => `<option value="${c}" ${c === selected.category ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="ewSave">บันทึก</button>
      `, (body) => {
        body.querySelector('#ewSave').addEventListener('click', () => {
          selected.name = body.querySelector('#ewName').value.trim() || selected.name;
          selected.category = body.querySelector('#ewCat').value;
          saveState();
          closeModal();
          renderWish();
        });
      });
    });

    document.getElementById('btnToggleBought')?.addEventListener('click', () => {
      selected.bought = !selected.bought;
      saveState();
      renderWish();
    });

    document.getElementById('btnDelWish')?.addEventListener('click', () => {
      w.items = w.items.filter((x) => x.id !== selected.id);
      w.selectedId = w.items[0]?.id || null;
      saveState();
      renderWish();
    });
  }

  // ======================== SETTINGS MODAL ========================
  function renderFirebaseSectionHtml() {
    const info = window.AppSync?.getInfo?.() || { configured: false, user: null, status: 'not_configured', message: '' };
    if (!info.configured) {
      return `
        <div class="expense-item" style="gap:6px">
          <div style="font-weight:600;font-size:0.9rem">ซิงค์ข้ามเครื่อง (Firebase)</div>
          <div class="slider-sub">ยังไม่ได้ใส่ค่า Config ใน <code>firebase-config.js</code> — ตอนนี้ข้อมูลยังบันทึกในเครื่อง (localStorage) อยู่ครับ</div>
        </div>
      `;
    }
    if (!info.user) {
      return `
        <div class="expense-item" style="gap:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <strong style="font-size:0.9rem">ซิงค์ข้ามเครื่อง (Firebase)</strong>
            <span class="badge">ออฟไลน์</span>
          </div>
          <div class="slider-sub">${esc(info.message)}</div>
          <button type="button" class="btn btn-primary btn-block" id="btnFirebaseSignIn">เข้าสู่ระบบด้วย Google</button>
        </div>
      `;
    }
    const badgeCls = info.status === 'error' ? 'bad' : info.status === 'synced' ? 'ok' : 'primary';
    return `
      <div class="expense-item" style="gap:8px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <strong style="font-size:0.9rem">${esc(info.user.name)}</strong>
          <span class="badge ${badgeCls}">${esc(info.message)}</span>
        </div>
        ${info.user.email ? `<div class="slider-sub">${esc(info.user.email)}</div>` : ''}
        <div class="btn-row">
          <button type="button" class="btn btn-sm" id="btnFirebaseSyncNow" style="flex:1">ซิงค์ตอนนี้</button>
          <button type="button" class="btn btn-danger btn-sm" id="btnFirebaseSignOut" style="flex:1">ออกจากระบบ</button>
        </div>
      </div>
    `;
  }

  function bindFirebaseSection(container) {
    container.querySelector('#btnFirebaseSignIn')?.addEventListener('click', async () => {
      const res = await window.AppSync?.signIn?.();
      if (res && !res.ok) showToast(res.error || 'เข้าสู่ระบบไม่สำเร็จ');
    });
    container.querySelector('#btnFirebaseSyncNow')?.addEventListener('click', async () => {
      await window.AppSync?.forceSync?.();
      showToast('ซิงค์ข้อมูลขึ้น Firebase แล้ว');
    });
    container.querySelector('#btnFirebaseSignOut')?.addEventListener('click', async () => {
      await window.AppSync?.signOut?.();
      showToast('ออกจากระบบแล้ว');
    });
  }

  document.getElementById('btnOpenSettings').addEventListener('click', () => {
    openModal('ตั้งค่าและสำรองข้อมูล', `
      <div id="firebaseSection">${renderFirebaseSectionHtml()}</div>
      <hr class="divider">
      <div class="card-subtitle">สามารถสำรองหรือย้ายข้อมูลเป็นไฟล์ JSON ได้ตลอดเวลา</div>
      <div class="btn-row">
        <button type="button" class="btn" id="btnExportFile" style="flex:1">ดาวน์โหลดไฟล์สำรอง</button>
        <button type="button" class="btn" id="btnCopyJson" style="flex:1">คัดลอกข้อความสำรอง</button>
      </div>
      <hr class="divider">
      <div class="form-field">
        <label>กู้ข้อมูลจากไฟล์ JSON หรือวางข้อความสำรอง</label>
        <textarea class="textarea" id="importText" placeholder='วางข้อมูลสำรองที่นี่...'></textarea>
      </div>
      <div class="btn-row">
        <label class="btn" style="flex:1;cursor:pointer">
          เปิดไฟล์สำรอง
          <input type="file" id="importFile" accept="application/json,.json" hidden>
        </label>
        <button type="button" class="btn btn-primary" id="btnImportText" style="flex:1">กู้ข้อมูล</button>
      </div>
      <hr class="divider">
      <button type="button" class="btn btn-danger btn-block" id="btnResetAll">เริ่มใหม่ทั้งหมด (รีเซ็ตตัวเลข)</button>
    `, (body) => {
      bindFirebaseSection(body);
      body.querySelector('#btnExportFile').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-${todayISO()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('ดาวน์โหลดไฟล์สำรองแล้ว');
      });

      body.querySelector('#btnCopyJson').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(state));
          showToast('คัดลอกข้อความสำรองแล้ว');
        } catch {
          body.querySelector('#importText').value = JSON.stringify(state);
          showToast('แสดงข้อความในช่องแล้ว กดคัดลอกได้เลย');
        }
      });

      const doImport = (raw) => {
        try {
          const parsed = JSON.parse(raw);
          state = mergeDeep(defaultState(), parsed);
          saveState();
          closeModal();
          switchTab(state.activeTab || 'month');
          showToast('กู้ข้อมูลสำเร็จ');
        } catch {
          showToast('รูปแบบข้อมูลไม่ถูกต้อง');
        }
      };

      body.querySelector('#btnImportText').addEventListener('click', () => {
        doImport(body.querySelector('#importText').value);
      });

      body.querySelector('#importFile').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => doImport(String(reader.result || ''));
        reader.readAsText(file);
      });

      body.querySelector('#btnResetAll').addEventListener('click', () => {
        if (!confirm('ต้องการรีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นใช่ไหม?')) return;
        state = defaultState();
        saveState();
        closeModal();
        switchTab('month');
        showToast('รีเซ็ตข้อมูลเรียบร้อย');
      });
    });
  });

  function renderActiveTab() {
    if (state.activeTab === 'month') renderMonth();
    else if (state.activeTab === 'dorm') renderDorm();
    else if (state.activeTab === 'grade') renderGrade();
    else if (state.activeTab === 'wish') renderWish();
  }

  // Theme toggle (light / dark)
  const THEME_KEY = 'seal_pocket_theme_v1';
  const LEGACY_THEME_KEY = 'pass_semester_theme_v1';
  const MOON_ICON = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
  const SUN_ICON = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const icon = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    const btn = document.getElementById('btnToggleTheme');
    if (icon) icon.innerHTML = isDark ? SUN_ICON : MOON_ICON;
    if (label) label.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
    if (btn) btn.setAttribute('aria-label', isDark ? 'สลับธีมสว่าง' : 'สลับธีมมืด');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch {}
  }

  const savedTheme = (() => {
    try { return localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY) || 'light'; } catch { return 'light'; }
  })();
  applyTheme(savedTheme);

  document.getElementById('btnToggleTheme')?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
    if (window.AppSync?.onThemeSaved) {
      window.AppSync.onThemeSaved();
    }
  });

  // Bridge for Firebase cloud sync module
  window.AppStateBridge = {
    getState: () => state,
    applyState: (newState) => {
      const currentTab = state.activeTab || 'month';
      state = mergeDeep(defaultState(), newState);
      state.activeTab = currentTab;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
      switchTab(state.activeTab || 'month');
    },
    getTheme: () => document.documentElement.getAttribute('data-theme') || 'light',
    applyTheme: (theme) => applyTheme(theme)
  };

  window.addEventListener('firebase-sync-update', () => {
    const sec = document.getElementById('firebaseSection');
    if (sec) {
      sec.innerHTML = renderFirebaseSectionHtml();
      bindFirebaseSection(sec);
    }
  });

  // Allow number fields to be cleared while editing.
  document.addEventListener('input', (event) => {
    if (event.target.matches('input[type="number"]') && event.target.value === '') {
      event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('change', (event) => {
    if (event.target.matches('input[type="number"]') && event.target.value === '') {
      event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('focusout', (event) => {
    const input = event.target;
    if (!input.matches('input[type="number"]') || input.value !== '') return;
    input.value = input.min || '0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // Initial render
  switchTab('month');
})();
