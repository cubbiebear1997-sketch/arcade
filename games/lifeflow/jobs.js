const JOBS = [
  {
    id: "teacher", title: "Teacher", emoji: "🎓", category: "Education",
    startingAge: 23, educationLevel: "Bachelor's", startingCash: 2500,
    salaryMonthly: 3800, bonusAnnual: 0, taxRate: 0.20,
    startingDebt: { studentLoans: 22000, creditCard: 0, autoLoan: 0, mortgage: 0 },
    benefits: { healthPlan: "PPO", healthPremiumMonthly: 140, "401kMatchPercent": 3, "401kContributionDefault": 5, hsaEligible: false, ptoDays: 12, pensionEligible: true, stockComp: false },
    expenses: { rent: 1200, utilities: 180, groceries: 350, transportation: 220, insurance: 180, debtPayments: 250, entertainment: 150, other: 125 },
    riskProfile: { layoffRisk: 5, burnoutRisk: 6, promotionSpeed: 4, incomeVolatility: 2, automationRisk: 2 },
    careerPath: { nextTitles: ["Senior Teacher", "Department Head", "Administrator"], promotionChanceAnnual: 0.18, salaryGrowthAnnual: 0.04 },
    specialPerk: "Pension track offers long-term retirement stability.", colorAccent: "#4CAF50",
    tagline: "Stable hours. Strong pension. Tight budget."
  },
  {
    id: "nurse", title: "Nurse", emoji: "🏥", category: "Healthcare",
    startingAge: 24, educationLevel: "Bachelor's", startingCash: 4000,
    salaryMonthly: 5200, bonusAnnual: 1000, taxRate: 0.23,
    startingDebt: { studentLoans: 28000, creditCard: 0, autoLoan: 4000, mortgage: 0 },
    benefits: { healthPlan: "PPO", healthPremiumMonthly: 120, "401kMatchPercent": 4, "401kContributionDefault": 6, hsaEligible: false, ptoDays: 18, pensionEligible: false, stockComp: false },
    expenses: { rent: 1450, utilities: 200, groceries: 425, transportation: 260, insurance: 220, debtPayments: 320, entertainment: 175, other: 150 },
    riskProfile: { layoffRisk: 2, burnoutRisk: 8, promotionSpeed: 5, incomeVolatility: 3, automationRisk: 1 },
    careerPath: { nextTitles: ["Charge Nurse", "Nurse Manager", "Advanced Practice"], promotionChanceAnnual: 0.22, salaryGrowthAnnual: 0.05 },
    specialPerk: "Can pick up overtime shifts for extra cash.", colorAccent: "#e91e63",
    tagline: "High demand. Overtime cash. Burnout risk."
  },
  {
    id: "software_engineer", title: "Software Engineer", emoji: "💻", category: "Technology",
    startingAge: 22, educationLevel: "Bachelor's", startingCash: 6000,
    salaryMonthly: 8000, bonusAnnual: 5000, taxRate: 0.27,
    startingDebt: { studentLoans: 18000, creditCard: 0, autoLoan: 0, mortgage: 0 },
    benefits: { healthPlan: "HDHP+HSA", healthPremiumMonthly: 100, "401kMatchPercent": 6, "401kContributionDefault": 8, hsaEligible: true, ptoDays: 20, pensionEligible: false, stockComp: true },
    expenses: { rent: 2200, utilities: 240, groceries: 450, transportation: 250, insurance: 240, debtPayments: 220, entertainment: 300, other: 200 },
    riskProfile: { layoffRisk: 6, burnoutRisk: 6, promotionSpeed: 7, incomeVolatility: 5, automationRisk: 4 },
    careerPath: { nextTitles: ["Senior Engineer", "Staff Engineer", "Eng Manager"], promotionChanceAnnual: 0.30, salaryGrowthAnnual: 0.08 },
    specialPerk: "Stock comp and RSUs with high salary ceiling.", colorAccent: "#2196F3",
    tagline: "Top pay. Layoff risk. Fastest growth path."
  },
  {
    id: "accountant", title: "Accountant", emoji: "📊", category: "Finance",
    startingAge: 23, educationLevel: "Bachelor's", startingCash: 5000,
    salaryMonthly: 5200, bonusAnnual: 2500, taxRate: 0.25,
    startingDebt: { studentLoans: 18000, creditCard: 0, autoLoan: 0, mortgage: 0 },
    benefits: { healthPlan: "PPO", healthPremiumMonthly: 140, "401kMatchPercent": 4, "401kContributionDefault": 6, hsaEligible: false, ptoDays: 15, pensionEligible: false, stockComp: false },
    expenses: { rent: 1400, utilities: 200, groceries: 400, transportation: 300, insurance: 200, debtPayments: 250, entertainment: 200, other: 150 },
    riskProfile: { layoffRisk: 3, burnoutRisk: 5, promotionSpeed: 6, incomeVolatility: 2, automationRisk: 3 },
    careerPath: { nextTitles: ["Senior Accountant", "Accounting Manager", "Controller"], promotionChanceAnnual: 0.24, salaryGrowthAnnual: 0.06 },
    specialPerk: "Stable path with strong financial literacy upside.", colorAccent: "#FF9800",
    tagline: "Reliable income. Low drama. Steady climb."
  },
  {
    id: "sales_rep", title: "Sales Rep", emoji: "🤝", category: "Sales",
    startingAge: 22, educationLevel: "Varies", startingCash: 3000,
    salaryMonthly: 3000, bonusAnnual: 12000, taxRate: 0.24,
    startingDebt: { studentLoans: 10000, creditCard: 1000, autoLoan: 6000, mortgage: 0 },
    benefits: { healthPlan: "Basic PPO", healthPremiumMonthly: 180, "401kMatchPercent": 3, "401kContributionDefault": 4, hsaEligible: false, ptoDays: 12, pensionEligible: false, stockComp: false },
    expenses: { rent: 1350, utilities: 180, groceries: 380, transportation: 350, insurance: 220, debtPayments: 300, entertainment: 275, other: 175 },
    riskProfile: { layoffRisk: 5, burnoutRisk: 6, promotionSpeed: 7, incomeVolatility: 8, automationRisk: 3 },
    careerPath: { nextTitles: ["Senior Rep", "Account Executive", "Sales Manager"], promotionChanceAnnual: 0.28, salaryGrowthAnnual: 0.07 },
    specialPerk: "Commission upside can accelerate wealth quickly.", colorAccent: "#9C27B0",
    tagline: "Low base. Huge commission ceiling. Volatile."
  },
  {
    id: "small_business_owner", title: "Business Owner", emoji: "🏪", category: "Entrepreneurship",
    startingAge: 25, educationLevel: "Varies", startingCash: 8000,
    salaryMonthly: 2500, bonusAnnual: 0, taxRate: 0.22,
    startingDebt: { studentLoans: 5000, creditCard: 3000, autoLoan: 0, mortgage: 0 },
    benefits: { healthPlan: "Individual", healthPremiumMonthly: 450, "401kMatchPercent": 0, "401kContributionDefault": 0, hsaEligible: true, ptoDays: 0, pensionEligible: false, stockComp: false },
    expenses: { rent: 1300, utilities: 200, groceries: 400, transportation: 250, insurance: 450, debtPayments: 250, entertainment: 150, other: 200 },
    riskProfile: { layoffRisk: 0, burnoutRisk: 8, promotionSpeed: 9, incomeVolatility: 9, automationRisk: 2 },
    careerPath: { nextTitles: ["Growing Owner", "Multi-Unit Owner", "Exit to Investor"], promotionChanceAnnual: 0.15, salaryGrowthAnnual: 0.10 },
    specialPerk: "Unlimited upside. No benefits. All the risk.", colorAccent: "#FF5722",
    tagline: "Sky-high upside. No safety net. Your rules."
  }
];
