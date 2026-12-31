const EVENTS = [
  {
    id: "annual_raise_review",
    title: "Performance Review",
    emoji: "📋",
    category: "career",
    trigger: { minMonth: 6, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Your manager sits down with you for your annual review. The conversation could go several ways.",
    choices: [
      { id: "ask_for_raise", text: "Push for a raise", effects: { salaryMonthly: 200, stress: 2, negotiationSkill: 1, careerProgress: 2 }, outcome: "You negotiated confidently. +$200/mo salary." },
      { id: "play_it_safe", text: "Thank them and stay steady", effects: { stress: -1, careerProgress: 1 }, outcome: "You kept it smooth. Stress down slightly." },
      { id: "ask_for_more_scope", text: "Ask for more responsibility", effects: { stress: 1, careerProgress: 3, salaryMonthly: 100 }, outcome: "More scope, more visibility. +$100/mo, career progress up." }
    ]
  },
  {
    id: "promotion_opportunity",
    title: "Promotion Opens Up",
    emoji: "🚀",
    category: "career",
    trigger: { minMonth: 10, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "A senior role opens up internally. Taking it means more money—and more pressure.",
    choices: [
      { id: "take_promotion", text: "Go for it", effects: { salaryMonthly: 500, stress: 5, careerProgress: 5, happiness: 2 }, outcome: "Promoted! +$500/mo. But the stress is real." },
      { id: "decline_promotion", text: "Keep your current role", effects: { stress: -2, happiness: 1 }, outcome: "You passed. Comfortable for now." }
    ]
  },
  {
    id: "layoff_rumor",
    title: "Layoff Rumors",
    emoji: "⚠️",
    category: "career",
    trigger: { minMonth: 4, maxMonth: 999, requiredJobIds: ["software_engineer", "sales_rep"], minCash: 0, minAge: 22 },
    description: "Whispers in the office—headcount cuts may be coming. You need to decide how to play this.",
    choices: [
      { id: "start_job_search", text: "Quietly start job searching", effects: { stress: 3, careerProgress: 2, energy: -2 }, outcome: "You're networking hard. Stressful, but smart." },
      { id: "save_everything", text: "Cut spending, build cash cushion", effects: { cash: 400, stress: 2, happiness: -1 }, outcome: "You tightened the belt. Extra $400 saved." },
      { id: "ignore_it", text: "Ignore the rumors", effects: { stress: -1 }, outcome: "You stay unbothered. Risky, but zen." }
    ]
  },
  {
    id: "car_repair",
    title: "Transmission Trouble",
    emoji: "🔧",
    category: "financial",
    trigger: { minMonth: 1, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Your car just threw a fit. The mechanic says it's your transmission—$1,800 to fix it.",
    choices: [
      { id: "pay_cash", text: "Pay cash", effects: { cash: -1800, stress: 2 }, outcome: "Ouch. Car's fixed, wallet is not." },
      { id: "use_credit_card", text: "Put it on a credit card", effects: { creditCard: 1800, stress: 3, creditScore: -10 }, outcome: "Kicked the cost down the road. Credit score dips." },
      { id: "sell_car", text: "Sell it, switch to transit", effects: { transportation: -120, stress: 1, energy: -2 }, outcome: "No car, no payment. -$120/mo expenses. Energy hit." }
    ]
  },
  {
    id: "medical_bill",
    title: "Unexpected Medical Bill",
    emoji: "🏥",
    category: "financial",
    trigger: { minMonth: 1, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "A surprise medical situation left you with a $1,200 out-of-pocket bill.",
    choices: [
      { id: "pay_from_cash", text: "Pay from savings", effects: { cash: -1200, stress: 2 }, outcome: "Handled. Painful, but done." },
      { id: "payment_plan", text: "Set up a payment plan", effects: { debtPayments: 75, stress: 2 }, outcome: "+$75/mo in payments. Spreads the pain." },
      { id: "use_hsa", text: "Use your HSA", effects: { hsaBalance: -1200, stress: -1 }, outcome: "That's what the HSA is for. Zero stress." }
    ]
  },
  {
    id: "rent_increase",
    title: "Rent Hike Notice",
    emoji: "🏠",
    category: "financial",
    trigger: { minMonth: 5, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Your landlord just slid a notice under the door—rent goes up next month.",
    choices: [
      { id: "accept_increase", text: "Stay put and accept it", effects: { rent: 150, stress: 1 }, outcome: "+$150/mo rent. Convenient but expensive." },
      { id: "find_roommate", text: "Get a roommate", effects: { rent: -400, happiness: -2, stress: 1 }, outcome: "-$400/mo rent, but your privacy takes a hit." },
      { id: "move", text: "Move to a cheaper place", effects: { rent: -250, cash: -700, stress: 3 }, outcome: "Moving costs $700 up front but saves $250/mo." }
    ]
  },
  {
    id: "tax_refund",
    title: "Tax Refund Season",
    emoji: "💸",
    category: "financial",
    trigger: { minMonth: 3, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Your tax refund just hit—$1,200. Not life-changing, but enough to make a smart move.",
    choices: [
      { id: "save_it", text: "Drop it in savings", effects: { cash: 1200, stress: -1 }, outcome: "Emergency fund gets fatter. Smart." },
      { id: "invest_it", text: "Put it in your brokerage", effects: { brokerage: 1200, investingSkill: 1 }, outcome: "Invested. Compounding starts now." },
      { id: "pay_debt", text: "Smash some student debt", effects: { studentLoans: -1200, stress: -2 }, outcome: "Loans down $1,200. Stress noticeably lower." }
    ]
  },
  {
    id: "side_hustle_offer",
    title: "Weekend Side Hustle",
    emoji: "⚡",
    category: "opportunity",
    trigger: { minMonth: 2, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "A contact offers you a flexible gig that pays $300/month on weekends.",
    choices: [
      { id: "take_side_hustle", text: "Take it", effects: { sideHustleMonthly: 300, stress: 2, energy: -4 }, outcome: "+$300/mo. But weekends are gone." },
      { id: "decline_side_hustle", text: "Pass", effects: { happiness: 1, stress: -1 }, outcome: "You keep your sanity and your Saturdays." }
    ]
  },
  {
    id: "market_correction",
    title: "Market Correction",
    emoji: "📉",
    category: "investment",
    trigger: { minMonth: 4, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Markets drop 15%. Your portfolio is down, and financial Twitter is in flames.",
    choices: [
      { id: "buy_more", text: "Keep buying through the dip", effects: { cash: -1000, brokerage: 1200, investingSkill: 2, stress: 2 }, outcome: "You bought the dip. Stress up, portfolio positioned." },
      { id: "do_nothing", text: "Stay the course", effects: { stress: 1, investingSkill: 1 }, outcome: "Steady hands. Discipline is an investing superpower." },
      { id: "sell", text: "Sell to cut losses", effects: { brokerage: -500, cash: 500, stress: -1, investingSkill: -1 }, outcome: "You sold. Locked in losses. Investing skill suffers." }
    ]
  },
  {
    id: "bull_market",
    title: "Bull Market Surge",
    emoji: "📈",
    category: "investment",
    trigger: { minMonth: 6, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Markets are ripping higher. Your portfolio is glowing green. Everyone feels like a genius.",
    choices: [
      { id: "take_some_profit", text: "Take some profits", effects: { cash: 1000, brokerage: -800, stress: -1 }, outcome: "Locked in some gains. Smart risk management." },
      { id: "stay_invested", text: "Let it ride", effects: { brokerage: 800, happiness: 2 }, outcome: "Stayed in. Portfolio keeps climbing." },
      { id: "go_aggressive", text: "Go more aggressive", effects: { cash: -1500, brokerage: 1500, stress: 3 }, outcome: "Doubled down. High conviction, high pressure." }
    ]
  },
  {
    id: "house_hack_opportunity",
    title: "House Hack Find",
    emoji: "🏡",
    category: "opportunity",
    trigger: { minMonth: 8, maxMonth: 999, requiredJobIds: [], minCash: 5000, minAge: 24 },
    description: "A small duplex comes up. You could live in one unit, rent the other for $650/mo.",
    choices: [
      { id: "buy_house_hack", text: "Buy it", effects: { cash: -5000, mortgage: 180000, homeowner: true, passiveIncomeMonthly: 450, stress: 4 }, outcome: "You're a landlord now. +$450/mo passive. Big debt though." },
      { id: "wait", text: "Wait for a better deal", effects: { stress: -1 }, outcome: "Patience. Right move if timing isn't right." }
    ]
  },
  {
    id: "parent_needs_help",
    title: "Family Needs Help",
    emoji: "👨‍👩‍👧",
    category: "life",
    trigger: { minMonth: 6, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 24 },
    description: "A family member hit a rough patch and reaches out for financial help.",
    choices: [
      { id: "help_generously", text: "Help as much as you can", effects: { cash: -1500, happiness: 2, stress: 2 }, outcome: "-$1,500 but you feel good about it." },
      { id: "help_small", text: "Chip in a little", effects: { cash: -500, happiness: 1, stress: 1 }, outcome: "Helped without breaking the bank." },
      { id: "cannot_help", text: "Explain you can't right now", effects: { happiness: -2, stress: 2 }, outcome: "Hard conversation. Relationship strain." }
    ]
  },
  {
    id: "networking_event",
    title: "Industry Mixer",
    emoji: "🍸",
    category: "career",
    trigger: { minMonth: 2, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "You're invited to an industry networking event. Could be a waste of time. Could change your career.",
    choices: [
      { id: "attend_and_engage", text: "Go and work the room", effects: { cash: -60, stress: 1, careerProgress: 2, negotiationSkill: 1 }, outcome: "Made solid connections. -$60, +career." },
      { id: "attend_quietly", text: "Attend but stay low-key", effects: { cash: -60, careerProgress: 1 }, outcome: "You showed up. That counts." },
      { id: "skip_it", text: "Skip it", effects: { stress: -1, energy: 2 }, outcome: "Stayed home. Recharged instead." }
    ]
  },
  {
    id: "subscription_audit",
    title: "Subscription Creep",
    emoji: "💳",
    category: "financial",
    trigger: { minMonth: 3, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "You glance at your bank statement and realize you're paying for 7 subscriptions you barely use.",
    choices: [
      { id: "cancel_all", text: "Cancel everything non-essential", effects: { other: -80, happiness: -1, stress: -1 }, outcome: "Saved $80/mo. Life slightly more boring." },
      { id: "cancel_some", text: "Trim the obvious waste", effects: { other: -40 }, outcome: "Cut the dead weight. $40/mo back." },
      { id: "keep_them", text: "You need them all, obviously", effects: { happiness: 1 }, outcome: "Subscriptions stay. Wallet weeps quietly." }
    ]
  },
  {
    id: "emergency_fund_test",
    title: "Water Heater Dies",
    emoji: "🚿",
    category: "financial",
    trigger: { minMonth: 1, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Cold showers are not a vibe. New water heater: $900.",
    choices: [
      { id: "pay_cash", text: "Pay from savings", effects: { cash: -900, stress: 1 }, outcome: "Handled. Emergency fund doing its job." },
      { id: "use_credit", text: "Finance it", effects: { creditCard: 900, stress: 3, creditScore: -5 }, outcome: "Kicked the bill. Credit score nudges down." }
    ]
  },
  {
    id: "coworker_conflict",
    title: "Workplace Friction",
    emoji: "😤",
    category: "career",
    trigger: { minMonth: 3, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "A coworker is taking credit for your work and it's starting to affect your reputation.",
    choices: [
      { id: "address_directly", text: "Confront them professionally", effects: { stress: 3, careerProgress: 2, negotiationSkill: 1 }, outcome: "Uncomfortable but necessary. Respect earned." },
      { id: "tell_manager", text: "Loop in your manager", effects: { stress: 2, careerProgress: 1 }, outcome: "Manager is aware. Situation stabilizes." },
      { id: "let_it_go", text: "Rise above it", effects: { stress: 1, happiness: -1 }, outcome: "You let it slide. Tension lingers." }
    ]
  },
  {
    id: "bonus_windfall",
    title: "Bigger Bonus Than Expected",
    emoji: "🎉",
    category: "financial",
    trigger: { minMonth: 6, maxMonth: 999, requiredJobIds: ["nurse", "software_engineer", "accountant", "sales_rep"], minCash: 0, minAge: 22 },
    description: "You crushed your targets. Your annual bonus came in 40% above what you expected—an extra $1,800.",
    choices: [
      { id: "invest_bonus", text: "Invest the whole thing", effects: { brokerage: 1800, investingSkill: 1 }, outcome: "All in. Wealth-building in motion." },
      { id: "split_wisely", text: "Split: half invest, half debt", effects: { brokerage: 900, studentLoans: -900 }, outcome: "Balanced move. Both priorities covered." },
      { id: "treat_yourself", text: "Treat yourself a little", effects: { cash: 800, brokerage: 600, happiness: 3 }, outcome: "Reward + save. Happiness up." }
    ]
  },
  {
    id: "skill_course",
    title: "Professional Development Opportunity",
    emoji: "📚",
    category: "career",
    trigger: { minMonth: 3, maxMonth: 999, requiredJobIds: [], minCash: 500, minAge: 22 },
    description: "A respected online course or certification in your field is on sale—$400.",
    choices: [
      { id: "buy_the_course", text: "Invest in yourself", effects: { cash: -400, careerProgress: 3, financialLiteracy: 1 }, outcome: "New skills. Career momentum builds." },
      { id: "find_free_version", text: "Find a free alternative", effects: { energy: -2, careerProgress: 1 }, outcome: "Learned something. Took more effort." },
      { id: "skip", text: "Not the right time", effects: { stress: -1 }, outcome: "Passed. Your call." }
    ]
  },
  {
    id: "friend_startup",
    title: "Friend's Startup Pitch",
    emoji: "💡",
    category: "investment",
    trigger: { minMonth: 6, maxMonth: 999, requiredJobIds: [], minCash: 1000, minAge: 22 },
    description: "Your friend is building a startup and wants $2,000 from you in exchange for equity. Could be nothing. Could be everything.",
    choices: [
      { id: "invest_in_friend", text: "Bet on your friend", effects: { cash: -2000, stress: 2, happiness: 1 }, outcome: "High-risk. You're in. Time will tell." },
      { id: "decline_politely", text: "Decline but wish them luck", effects: { stress: -1 }, outcome: "Smart or missed? You'll never know." }
    ]
  },
  {
    id: "identity_theft",
    title: "Identity Alert",
    emoji: "🔒",
    category: "financial",
    trigger: { minMonth: 4, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "You get an alert—someone tried to open a credit card in your name. Nothing was charged yet.",
    choices: [
      { id: "freeze_credit", text: "Freeze all three bureaus", effects: { stress: 2, creditScore: 5 }, outcome: "Frozen. You're protected. Stress of the process." },
      { id: "monitor_closely", text: "Watch it closely for now", effects: { stress: 1 }, outcome: "On alert. Could be fine. Could be a problem." }
    ]
  },
  {
    id: "burnout_warning",
    title: "Running on Empty",
    emoji: "😮‍💨",
    category: "life",
    trigger: { minMonth: 8, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "You've been pushing hard. Stress is high, energy is low, and you're starting to feel it.",
    choices: [
      { id: "take_a_vacation", text: "Book a short trip", effects: { cash: -800, stress: -6, happiness: 4, energy: 5 }, outcome: "Reset complete. You needed that." },
      { id: "long_weekend", text: "Take a long weekend", effects: { cash: -150, stress: -3, happiness: 2, energy: 3 }, outcome: "Mini recharge. Better." },
      { id: "push_through", text: "Push through it", effects: { stress: 3, energy: -3, careerProgress: 1 }, outcome: "Ground out more work. But at a cost." }
    ]
  },
  {
    id: "inflation_spike",
    title: "Grocery Prices Spike",
    emoji: "🛒",
    category: "financial",
    trigger: { minMonth: 3, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Inflation hits the grocery store hard. Your food bill is up meaningfully.",
    choices: [
      { id: "meal_prep", text: "Start meal prepping", effects: { groceries: -60, energy: -2, stress: 1 }, outcome: "Smart. $60/mo back. Takes discipline." },
      { id: "accept_it", text: "Just absorb the cost", effects: { groceries: 80 }, outcome: "+$80/mo expenses. Just how it is." },
      { id: "cut_elsewhere", text: "Cut from entertainment instead", effects: { entertainment: -80, happiness: -1 }, outcome: "Balanced the budget. Less fun though." }
    ]
  },
  {
    id: "unexpected_inheritance",
    title: "Unexpected Inheritance",
    emoji: "📜",
    category: "financial",
    trigger: { minMonth: 12, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 25 },
    description: "A distant relative left you $8,000. You didn't expect it.",
    choices: [
      { id: "invest_all", text: "Invest all of it", effects: { brokerage: 8000, investingSkill: 2 }, outcome: "Put to work immediately. Long-term thinking." },
      { id: "pay_off_debt", text: "Crush your highest-interest debt", effects: { creditCard: -4000, studentLoans: -4000, stress: -4 }, outcome: "Debt hammered. Major stress relief." },
      { id: "split_three_ways", text: "Split: save, invest, debt", effects: { cash: 2500, brokerage: 2500, studentLoans: -3000 }, outcome: "Balanced approach. All bases covered." }
    ]
  },
  {
    id: "recession_pressure",
    title: "Recession Headlines",
    emoji: "📰",
    category: "investment",
    trigger: { minMonth: 8, maxMonth: 999, requiredJobIds: [], minCash: 0, minAge: 22 },
    description: "Economists are warning of a coming recession. Do you change your financial posture?",
    choices: [
      { id: "build_cash", text: "Build up cash reserves", effects: { cash: 600, brokerage: -600, stress: -2 }, outcome: "Defensive move. Lower returns, better sleep." },
      { id: "stay_the_course", text: "Stay invested, stay calm", effects: { stress: 1, investingSkill: 1 }, outcome: "Conviction over fear. Historically correct." },
      { id: "panic_sell", text: "Move to safety now", effects: { brokerage: -1000, cash: 800, stress: -1, investingSkill: -2 }, outcome: "Panic sold. Locked in losses. Investing skill drops." }
    ]
  }
];
