const DEFAULT_PLAYER = {
  name: "Player",
  age: 22,
  month: 1,
  jobId: null,
  jobTitle: "Unemployed",
  cash: 0,
  taxRate: 0.25,
  debt: { studentLoans: 0, creditCard: 0, autoLoan: 0, mortgage: 0 },
  investments: { "401k": 0, brokerage: 0, realEstateEquity: 0 },
  income: { grossMonthly: 0, netMonthly: 0, sideHustleMonthly: 0, passiveIncomeMonthly: 0, bonusAnnual: 0 },
  expenses: { rent: 0, utilities: 0, groceries: 0, transportation: 0, insurance: 0, debtPayments: 0, entertainment: 0, other: 0 },
  benefits: { healthPlan: "None", healthPremiumMonthly: 0, "401kMatchPercent": 0, "401kContributionPercent": 0, hsaEligible: false, hsaBalance: 0, ptoDays: 0, pensionEligible: false, stockComp: false },
  life: { relationshipStatus: "single", children: 0, homeowner: false, carOwner: true, cityTier: "medium" },
  stats: { stress: 20, energy: 70, happiness: 55, careerProgress: 10, financialLiteracy: 10, negotiationSkill: 5, investingSkill: 5, creditScore: 690 },
  history: { jobChanges: 0, promotions: 0, layoffs: 0, monthsPlayed: 1, eventsTriggered: [] }
};

function createPlayerFromJob(job) {
  const p = JSON.parse(JSON.stringify(DEFAULT_PLAYER));
  p.age = job.startingAge;
  p.jobId = job.id;
  p.jobTitle = job.title;
  p.cash = job.startingCash;
  p.taxRate = job.taxRate;
  p.debt = { ...job.startingDebt };
  p.income = {
    grossMonthly: job.salaryMonthly,
    netMonthly: Math.round(job.salaryMonthly * (1 - job.taxRate)),
    sideHustleMonthly: 0,
    passiveIncomeMonthly: 0,
    bonusAnnual: job.bonusAnnual
  };
  p.expenses = { ...job.expenses };
  p.benefits = {
    healthPlan: job.benefits.healthPlan,
    healthPremiumMonthly: job.benefits.healthPremiumMonthly,
    "401kMatchPercent": job.benefits["401kMatchPercent"],
    "401kContributionPercent": job.benefits["401kContributionDefault"],
    hsaEligible: job.benefits.hsaEligible,
    hsaBalance: 0,
    ptoDays: job.benefits.ptoDays,
    pensionEligible: job.benefits.pensionEligible,
    stockComp: job.benefits.stockComp
  };
  return p;
}

function getTotalExpenses(player) {
  return Object.values(player.expenses).reduce((a, b) => a + b, 0) + player.benefits.healthPremiumMonthly;
}

function getTotalDebt(player) {
  return Object.values(player.debt).reduce((a, b) => a + b, 0);
}

function getTotalInvestments(player) {
  return Object.values(player.investments).reduce((a, b) => a + b, 0);
}

function getNetWorth(player) {
  return player.cash + getTotalInvestments(player) - getTotalDebt(player);
}

function get401kContribution(player) {
  return Math.round(player.income.grossMonthly * (player.benefits["401kContributionPercent"] / 100));
}

function getMonthlyCashFlow(player) {
  const income = player.income.netMonthly + player.income.sideHustleMonthly + player.income.passiveIncomeMonthly;
  return income - getTotalExpenses(player) - get401kContribution(player);
}

function clampStat(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function applyEffects(player, effects) {
  const p = JSON.parse(JSON.stringify(player));
  for (const [key, val] of Object.entries(effects)) {
    switch (key) {
      case 'cash': p.cash += val; break;
      case 'salaryMonthly':
        p.income.grossMonthly = Math.max(0, p.income.grossMonthly + val);
        p.income.netMonthly = Math.round(p.income.grossMonthly * (1 - p.taxRate));
        break;
      case 'sideHustleMonthly': p.income.sideHustleMonthly = Math.max(0, p.income.sideHustleMonthly + val); break;
      case 'passiveIncomeMonthly': p.income.passiveIncomeMonthly = Math.max(0, p.income.passiveIncomeMonthly + val); break;
      case 'rent': p.expenses.rent = Math.max(0, p.expenses.rent + val); break;
      case 'groceries': p.expenses.groceries = Math.max(0, p.expenses.groceries + val); break;
      case 'transportation': p.expenses.transportation = Math.max(0, p.expenses.transportation + val); break;
      case 'entertainment': p.expenses.entertainment = Math.max(0, p.expenses.entertainment + val); break;
      case 'debtPayments': p.expenses.debtPayments = Math.max(0, p.expenses.debtPayments + val); break;
      case 'other': p.expenses.other = Math.max(0, p.expenses.other + val); break;
      case 'studentLoans': p.debt.studentLoans = Math.max(0, p.debt.studentLoans + val); break;
      case 'creditCard': p.debt.creditCard = Math.max(0, p.debt.creditCard + val); break;
      case 'autoLoan': p.debt.autoLoan = Math.max(0, p.debt.autoLoan + val); break;
      case 'mortgage': p.debt.mortgage = Math.max(0, p.debt.mortgage + val); break;
      case 'brokerage': p.investments.brokerage = Math.max(0, p.investments.brokerage + val); break;
      case 'hsaBalance': p.benefits.hsaBalance = Math.max(0, p.benefits.hsaBalance + val); break;
      case 'homeowner': p.life.homeowner = val; break;
      case 'stress': p.stats.stress = clampStat(p.stats.stress + val); break;
      case 'energy': p.stats.energy = clampStat(p.stats.energy + val); break;
      case 'happiness': p.stats.happiness = clampStat(p.stats.happiness + val); break;
      case 'careerProgress': p.stats.careerProgress = clampStat(p.stats.careerProgress + val); break;
      case 'financialLiteracy': p.stats.financialLiteracy = clampStat(p.stats.financialLiteracy + val); break;
      case 'negotiationSkill': p.stats.negotiationSkill = clampStat(p.stats.negotiationSkill + val); break;
      case 'investingSkill': p.stats.investingSkill = clampStat(p.stats.investingSkill + val); break;
      case 'creditScore': p.stats.creditScore = clampStat(p.stats.creditScore + val, 300, 850); break;
    }
  }
  p.cash = Math.max(0, p.cash);
  return p;
}
