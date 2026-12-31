'use strict';

// ─── GAME STATE ────────────────────────────────────────────────
let player = null;
let currentJob = null;
let gameLog = [];
let pendingEvent = null;
let investmentGrowthRate = 0.006; // ~7% annual / 12

// ─── INIT ──────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  renderJobSelect();
  loadGame();
});

function renderJobSelect() {
  const grid = document.getElementById('job-grid');
  grid.innerHTML = '';
  JOBS.forEach(job => {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.style.setProperty('--job-color', job.colorAccent);
    card.innerHTML = `
      <span class="job-emoji">${job.emoji}</span>
      <h3>${job.title}</h3>
      <div class="job-category">${job.category}</div>
      <div class="job-tagline">${job.tagline}</div>
      <div class="job-stats-mini">
        <div class="job-stat-pill"><span>Salary </span><strong>$${job.salaryMonthly.toLocaleString()}/mo</strong></div>
        <div class="job-stat-pill"><span>Start </span><strong>$${job.startingCash.toLocaleString()}</strong></div>
        <div class="job-stat-pill"><span>401k </span><strong>${job.benefits['401kMatchPercent']}% match</strong></div>
        <div class="job-stat-pill"><span>Growth </span><strong>${Math.round(job.careerPath.salaryGrowthAnnual * 100)}%/yr</strong></div>
      </div>
    `;
    card.addEventListener('click', () => startGame(job));
    grid.appendChild(card);
  });
}

function startGame(job) {
  currentJob = job;
  player = createPlayerFromJob(job);
  gameLog = [];
  addLog('Game started', `You began your career as a <b>${job.title}</b>. Good luck.`);
  showScreen('game');
  renderDashboard();
}

// ─── ADVANCE MONTH ─────────────────────────────────────────────
function advanceMonth() {
  if (pendingEvent) return; // must resolve event first

  // Income
  const income = player.income.netMonthly + player.income.sideHustleMonthly + player.income.passiveIncomeMonthly;
  const expenses = getTotalExpenses(player);
  const k401c = get401kContribution(player);
  const matchPct = player.benefits['401kMatchPercent'];
  const matchAmount = Math.round(player.income.grossMonthly * (matchPct / 100));

  player.cash += income - expenses - k401c;
  player.investments['401k'] += k401c + matchAmount;

  // Investment growth
  player.investments.brokerage = Math.round(player.investments.brokerage * (1 + investmentGrowthRate));
  player.investments['401k'] = Math.round(player.investments['401k'] * (1 + investmentGrowthRate));

  // Credit card interest
  if (player.debt.creditCard > 0) {
    player.debt.creditCard = Math.round(player.debt.creditCard * 1.018);
  }

  // Passive income fluctuation for business owner
  if (player.jobId === 'small_business_owner') {
    const swing = (Math.random() - 0.35) * 400;
    player.income.passiveIncomeMonthly = Math.max(0, player.income.passiveIncomeMonthly + swing);
  }

  player.month++;
  player.age = currentJob.startingAge + Math.floor((player.month - 1) / 12);
  player.history.monthsPlayed++;

  // Annual events
  if (player.month % 12 === 1) {
    const annualBonus = Math.round(player.income.bonusAnnual * (0.8 + Math.random() * 0.4));
    if (annualBonus > 0) {
      player.cash += annualBonus;
      addLog(formatMonth(), `Annual bonus: <b>+$${annualBonus.toLocaleString()}</b>`);
    }
    // Salary growth
    const growth = currentJob.careerPath.salaryGrowthAnnual;
    const raise = Math.round(player.income.grossMonthly * growth * (0.7 + Math.random() * 0.6));
    player.income.grossMonthly += raise;
    player.income.netMonthly = Math.round(player.income.grossMonthly * (1 - player.taxRate));
    if (raise > 0) addLog(formatMonth(), `Annual raise: <b>+$${raise}/mo</b>`);
  }

  // Stress recovery
  player.stats.stress = clampStat(player.stats.stress - 1);
  player.stats.energy = clampStat(player.stats.energy + 1);

  // Cash floor warning
  if (player.cash < 0) {
    player.cash = 0;
    player.stats.stress = clampStat(player.stats.stress + 5);
    addLog(formatMonth(), `⚠️ Ran out of cash! <b>Stress spikes.</b>`);
  }

  addLog(formatMonth(), `Month closed. Cash flow: <b>${getMonthlyCashFlowStr()}</b>`);

  // Trigger event
  const event = pickEvent();
  if (event) {
    pendingEvent = event;
    showEvent(event);
  }

  saveGame();
  renderDashboard();
  checkWinCondition();
}

function getMonthlyCashFlowStr() {
  const flow = getMonthlyCashFlow(player);
  return (flow >= 0 ? '+' : '') + '$' + flow.toLocaleString();
}

// ─── ACTIONS ───────────────────────────────────────────────────
function actionSaveCash() {
  const amount = Math.min(500, Math.max(0, player.cash - 500));
  if (amount <= 0) { toast('Not enough cash to save right now.'); return; }
  player.cash -= amount;
  player.investments['401k'] += 0; // savings is just held in cash buffer
  player.stats.stress = clampStat(player.stats.stress - 1);
  addLog(formatMonth(), `Saved <b>$${amount}</b> in emergency fund.`);
  toast(`Saved $${amount} → Emergency buffer built.`);
  renderDashboard();
  saveGame();
}

function actionInvestBrokerage() {
  const amount = 500;
  if (player.cash < amount) { toast('Need at least $500 to invest.'); return; }
  player.cash -= amount;
  player.investments.brokerage += amount;
  player.stats.investingSkill = clampStat(player.stats.investingSkill + 1);
  addLog(formatMonth(), `Invested <b>$${amount}</b> into index fund.`);
  toast(`$${amount} → Brokerage. Compounding begins.`);
  renderDashboard();
  saveGame();
}

function actionIncrease401k() {
  if (player.benefits['401kContributionPercent'] >= 20) { toast('Already at max 401k contribution.'); return; }
  player.benefits['401kContributionPercent'] += 1;
  player.stats.financialLiteracy = clampStat(player.stats.financialLiteracy + 1);
  addLog(formatMonth(), `401k contribution increased to <b>${player.benefits['401kContributionPercent']}%</b>.`);
  toast(`401k → ${player.benefits['401kContributionPercent']}%. Employer match: ${player.benefits['401kMatchPercent']}%.`);
  renderDashboard();
  saveGame();
}

function actionPayDebt() {
  const amount = 500;
  if (player.cash < amount) { toast('Need at least $500 to pay extra debt.'); return; }
  // Pay highest interest first: credit card > auto > student
  if (player.debt.creditCard > 0) {
    const pay = Math.min(amount, player.debt.creditCard);
    player.debt.creditCard -= pay;
    player.cash -= pay;
    addLog(formatMonth(), `Paid <b>$${pay}</b> toward credit card debt.`);
    toast(`$${pay} → Credit card. High interest slain.`);
  } else if (player.debt.autoLoan > 0) {
    const pay = Math.min(amount, player.debt.autoLoan);
    player.debt.autoLoan -= pay;
    player.cash -= pay;
    addLog(formatMonth(), `Paid <b>$${pay}</b> toward auto loan.`);
    toast(`$${pay} → Auto loan.`);
  } else if (player.debt.studentLoans > 0) {
    const pay = Math.min(amount, player.debt.studentLoans);
    player.debt.studentLoans -= pay;
    player.cash -= pay;
    player.stats.stress = clampStat(player.stats.stress - 2);
    addLog(formatMonth(), `Paid <b>$${pay}</b> toward student loans.`);
    toast(`$${pay} → Student loans. Debt shrinking.`);
  } else {
    toast('No debt to pay down. 🎉');
    return;
  }
  renderDashboard();
  saveGame();
}

function actionSearchPromotion() {
  const job = currentJob;
  const chance = job.careerPath.promotionChanceAnnual / 12;
  const roll = Math.random();
  player.stats.stress = clampStat(player.stats.stress + 2);
  if (roll < chance * (1 + player.stats.careerProgress / 100)) {
    const raise = Math.round(player.income.grossMonthly * 0.12 * (0.8 + Math.random() * 0.4));
    player.income.grossMonthly += raise;
    player.income.netMonthly = Math.round(player.income.grossMonthly * (1 - player.taxRate));
    player.stats.careerProgress = clampStat(player.stats.careerProgress + 10);
    player.history.promotions++;
    addLog(formatMonth(), `🚀 Promoted! Salary +<b>$${raise}/mo</b>.`);
    toast(`Promoted! +$${raise}/mo. Keep climbing.`);
  } else {
    player.stats.careerProgress = clampStat(player.stats.careerProgress + 2);
    addLog(formatMonth(), `Promotion search — not yet. Keep building.`);
    toast('Not this time. Keep building your profile.');
  }
  renderDashboard();
  saveGame();
}

// ─── EVENT SYSTEM ──────────────────────────────────────────────
function pickEvent() {
  if (Math.random() > 0.65) return null; // ~65% chance each month
  const eligible = EVENTS.filter(e => {
    const t = e.trigger;
    if (player.month < t.minMonth || player.month > t.maxMonth) return false;
    if (t.minCash > player.cash) return false;
    if (t.minAge > player.age) return false;
    if (t.requiredJobIds.length > 0 && !t.requiredJobIds.includes(player.jobId)) return false;
    // Don't repeat too frequently
    const lastSeen = player.history.eventsTriggered.lastIndexOf(e.id);
    if (lastSeen >= 0 && player.history.eventsTriggered.length - lastSeen < 8) return false;
    return true;
  });
  if (eligible.length === 0) return null;
  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  player.history.eventsTriggered.push(pick.id);
  return pick;
}

function showEvent(event) {
  const modal = document.getElementById('event-modal');
  document.getElementById('ev-emoji').textContent = event.emoji;
  document.getElementById('ev-category').textContent = event.category.toUpperCase();
  document.getElementById('ev-title').textContent = event.title;
  document.getElementById('ev-desc').textContent = event.description;
  const choicesEl = document.getElementById('ev-choices');
  choicesEl.innerHTML = '';
  event.choices.forEach(choice => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = choice.text;
    btn.addEventListener('click', () => resolveEvent(choice));
    choicesEl.appendChild(btn);
  });
  modal.classList.add('open');
}

function resolveEvent(choice) {
  const modal = document.getElementById('event-modal');
  modal.classList.remove('open');
  player = applyEffects(player, choice.effects);
  addLog(formatMonth(), `Event resolved: <b>${choice.outcome || choice.text}</b>`);
  toast(choice.outcome || `Choice made: ${choice.text}`);
  pendingEvent = null;
  renderDashboard();
  saveGame();
}

// ─── WIN CONDITION ─────────────────────────────────────────────
function checkWinCondition() {
  const totalExp = getTotalExpenses(player);
  const passiveIncome = player.income.passiveIncomeMonthly + (player.investments.brokerage * investmentGrowthRate);
  const netWorth = getNetWorth(player);

  if (passiveIncome >= totalExp) {
    showEndScreen('win', 'Financial Freedom!',
      `Your passive income covers all your expenses. You\'ve escaped the paycheck cycle.`);
  } else if (netWorth >= 1000000) {
    showEndScreen('win', 'Millionaire!',
      `Net worth crossed $1,000,000. Not everyone gets here—you did.`);
  }
}

function showEndScreen(type, title, subtitle) {
  showScreen('end');
  document.getElementById('end-emoji').textContent = type === 'win' ? '🏆' : '💀';
  document.getElementById('end-title').textContent = title;
  document.getElementById('end-subtitle').textContent = subtitle;
  document.getElementById('end-months').textContent = player.history.monthsPlayed;
  document.getElementById('end-networth').textContent = '$' + getNetWorth(player).toLocaleString();
  document.getElementById('end-age').textContent = player.age;
  document.getElementById('end-promotions').textContent = player.history.promotions;
}

// ─── RENDER ────────────────────────────────────────────────────
function renderDashboard() {
  const nw = getNetWorth(player);
  const flow = getMonthlyCashFlow(player);
  const totalDebt = getTotalDebt(player);
  const totalExp = getTotalExpenses(player);

  // Header
  document.getElementById('hdr-month').textContent = formatMonth();
  document.getElementById('hdr-age').textContent = player.age;
  document.getElementById('hdr-networth').textContent = '$' + nw.toLocaleString();
  const nwEl = document.getElementById('hdr-networth');
  nwEl.className = 'value ' + (nw > 0 ? 'positive' : 'negative');

  // Stat cards
  document.getElementById('card-cash').textContent = '$' + player.cash.toLocaleString();
  document.getElementById('card-flow').textContent = (flow >= 0 ? '+' : '') + '$' + flow.toLocaleString();
  document.getElementById('card-flow').parentElement.className = 'stat-card ' + (flow >= 0 ? 'positive' : 'negative');
  document.getElementById('card-invest').textContent = '$' + getTotalInvestments(player).toLocaleString();
  document.getElementById('card-debt').textContent = totalDebt > 0 ? '-$' + totalDebt.toLocaleString() : '$0';
  document.getElementById('card-debt').parentElement.className = 'stat-card ' + (totalDebt > 0 ? 'negative' : 'positive');

  // Cashflow breakdown
  renderCashflow(flow, totalExp);

  // Debt list
  renderDebtList();

  // Investment list
  renderInvestList();

  // Stat bars
  renderStatBars();

  // Stress banner
  const banner = document.getElementById('stress-banner');
  if (player.stats.stress >= 75) {
    banner.textContent = `⚠️ Stress is at ${player.stats.stress}/100 — burnout risk is high. Take a vacation or reduce workload.`;
    banner.classList.add('visible');
  } else {
    banner.classList.remove('visible');
  }

  // Log
  renderLog();
}

function renderCashflow(flow, totalExp) {
  const inc = player.income;
  document.getElementById('cf-gross').textContent = '$' + inc.grossMonthly.toLocaleString();
  document.getElementById('cf-net').textContent = '$' + inc.netMonthly.toLocaleString();
  document.getElementById('cf-side').textContent = inc.sideHustleMonthly > 0 ? '+$' + inc.sideHustleMonthly.toLocaleString() : '—';
  document.getElementById('cf-passive').textContent = inc.passiveIncomeMonthly > 0 ? '+$' + inc.passiveIncomeMonthly.toLocaleString() : '—';

  const exp = player.expenses;
  document.getElementById('cf-rent').textContent = '$' + exp.rent.toLocaleString();
  document.getElementById('cf-food').textContent = '$' + exp.groceries.toLocaleString();
  document.getElementById('cf-transport').textContent = '$' + exp.transportation.toLocaleString();
  document.getElementById('cf-health').textContent = '$' + player.benefits.healthPremiumMonthly.toLocaleString();
  document.getElementById('cf-debt').textContent = '$' + exp.debtPayments.toLocaleString();
  document.getElementById('cf-other').textContent = '$' + (exp.utilities + exp.insurance + exp.entertainment + exp.other).toLocaleString();
  document.getElementById('cf-401k').textContent = '-$' + get401kContribution(player).toLocaleString();

  const totalEl = document.getElementById('cf-total');
  totalEl.textContent = (flow >= 0 ? '+' : '') + '$' + flow.toLocaleString() + '/mo';
  totalEl.className = 'total-val ' + (flow >= 0 ? 'income-val' : 'expense-val');

  const badge = document.getElementById('cf-badge');
  badge.textContent = flow >= 0 ? 'Positive' : 'Deficit';
  badge.className = 'panel-badge ' + (flow >= 0 ? 'positive' : 'negative');
}

function renderDebtList() {
  const el = document.getElementById('debt-list');
  const d = player.debt;
  const items = [
    ['Student Loans', d.studentLoans],
    ['Credit Card', d.creditCard],
    ['Auto Loan', d.autoLoan],
    ['Mortgage', d.mortgage]
  ].filter(([, v]) => v > 0);

  if (items.length === 0) {
    el.innerHTML = '<div class="debt-item"><span class="d-label">No debt 🎉</span><span class="d-val" style="color:var(--green)">$0</span></div>';
  } else {
    el.innerHTML = items.map(([label, val]) =>
      `<div class="debt-item"><span class="d-label">${label}</span><span class="d-val">$${val.toLocaleString()}</span></div>`
    ).join('');
  }
}

function renderInvestList() {
  const el = document.getElementById('invest-list');
  const i = player.investments;
  const items = [
    ['401(k)', i['401k']],
    ['Brokerage', i.brokerage],
    ['Real Estate', i.realEstateEquity]
  ];
  el.innerHTML = items.map(([label, val]) =>
    `<div class="invest-item"><span class="i-label">${label}</span><span class="i-val">$${val.toLocaleString()}</span></div>`
  ).join('');
}

function renderStatBars() {
  const stats = [
    { id: 'bar-stress', label: 'Stress', val: player.stats.stress, color: '#ff5555', invert: true },
    { id: 'bar-energy', label: 'Energy', val: player.stats.energy, color: '#c8f135' },
    { id: 'bar-happy', label: 'Happy', val: player.stats.happiness, color: '#55bbff' },
    { id: 'bar-career', label: 'Career', val: player.stats.careerProgress, color: '#f0a535' },
    { id: 'bar-invest', label: 'Invest', val: player.stats.investingSkill, color: '#55ff88' },
    { id: 'bar-credit', label: 'Credit', val: Math.round((player.stats.creditScore - 300) / 5.5), color: '#aa88ff' }
  ];
  stats.forEach(s => {
    const fill = document.getElementById(s.id);
    if (!fill) return;
    fill.style.width = s.val + '%';
    fill.style.background = s.color;
    const row = fill.closest('.stat-bar-row');
    if (row) {
      const valEl = row.querySelector('.stat-bar-val');
      if (valEl) valEl.textContent = s.id === 'bar-credit' ? player.stats.creditScore : s.val;
    }
  });
}

function renderLog() {
  const el = document.getElementById('game-log');
  el.innerHTML = [...gameLog].reverse().slice(0, 20).map(entry =>
    `<div class="log-entry"><span class="log-month">${entry.month}</span><span class="log-msg">${entry.msg}</span></div>`
  ).join('');
}

// ─── UTILS ─────────────────────────────────────────────────────
function formatMonth() {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const m = ((player.month - 1) % 12);
  const y = Math.floor((player.month - 1) / 12) + 1;
  return `Y${y} ${months[m]}`;
}

function addLog(month, msg) {
  gameLog.push({ month, msg });
}

function toast(msg) {
  const el = document.getElementById('outcome-toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3000);
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}

// ─── SAVE / LOAD ───────────────────────────────────────────────
function saveGame() {
  try {
    localStorage.setItem('lifeflow_save', JSON.stringify({ player, gameLog, currentJobId: currentJob?.id }));
  } catch(e) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem('lifeflow_save');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.player && data.currentJobId) {
      player = data.player;
      gameLog = data.gameLog || [];
      currentJob = JOBS.find(j => j.id === data.currentJobId);
      if (currentJob) {
        showScreen('game');
        renderDashboard();
      }
    }
  } catch(e) {}
}

function resetGame() {
  localStorage.removeItem('lifeflow_save');
  player = null; currentJob = null; gameLog = []; pendingEvent = null;
  showScreen('select');
  renderJobSelect();
}
