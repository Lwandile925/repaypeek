
import PeekScanner from "./PeekScanner.jsx";
import DealBattle from "./DealBattle.jsx";
import PropertyFinance from "./PropertyFinance.jsx";
import AffordabilityChecker from "./AffordabilityChecker.jsx";
import DealerTrickChecker from "./DealerTrickChecker.jsx";
import LifeAfterInstalment from "./LifeAfterInstalment.jsx";
import WhatIfSimulator from "./WhatIfSimulator.jsx";
import FinancialXRay from "./FinancialXRay.jsx";
import CashVsFinance from "./CashVsFinance.jsx";
import Dashboard from "./Dashboard.jsx";
import SavedCalculations from "./SavedCalculations.jsx";
import { saveCalculation } from "./savedCalculations.js";

import { useMemo, useState } from "react";

import {
  LayoutDashboard,
  CarFront,
  House,
  Scale,
  ScanSearch,
  Menu,
  X,
  Wallet,
  TrendingUp,
  ShieldCheck,
  ArrowUpRight,
  Share2,
  Info,
  Calculator,
  Fuel,
  GitCompareArrows,
  Activity,
  ChevronUp,
  ChevronDown,
  ArrowLeftRight,
  Bookmark,
  Save,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

import { motion } from "framer-motion";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const numberValue = (value) => Math.max(0, Number(value) || 0);

function calculateLoan(principal, annualRate, months, balloon) {
  if (months <= 0) return 0;

  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) {
    return Math.max(0, (principal - balloon) / months);
  }

  const discount = balloon / Math.pow(1 + monthlyRate, months);
  const denominator = 1 - Math.pow(1 + monthlyRate, -months);

  return Math.max(
    0,
    ((principal - discount) * monthlyRate) / denominator
  );
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [vehiclePrice, setVehiclePrice] = useState(350000);
  const [deposit, setDeposit] = useState(50000);
  const [interestRate, setInterestRate] = useState(11.75);
  const [term, setTerm] = useState(72);
  const [balloonPercent, setBalloonPercent] = useState(20);
  const [initiationFee, setInitiationFee] = useState(1207.50);
  const [monthlyFee, setMonthlyFee] = useState(69);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const scrollNavigation = (direction) => {
    const nav = document.querySelector(".nav-list");

    if (!nav) return;

    nav.scrollBy({
      top: direction * 180,
      behavior: "smooth",
    });
  };

  const calculations = useMemo(() => {
    const price = numberValue(vehiclePrice);
    const downPayment = Math.min(numberValue(deposit), price);
    const financed = Math.max(0, price - downPayment);
    const balloon = financed * (numberValue(balloonPercent) / 100);

    const instalment = calculateLoan(
      financed,
      numberValue(interestRate),
      Number(term),
      balloon
    );

    const instalmentsTotal = instalment * Number(term);
    const serviceFees = numberValue(monthlyFee) * Number(term);
    const feesTotal = numberValue(initiationFee) + serviceFees;
    const interest = Math.max(0, instalmentsTotal + balloon - financed);

    const totalCost =
      downPayment + instalmentsTotal + balloon + feesTotal;

    return {
      financed,
      balloon,
      instalment,
      instalmentsTotal,
      serviceFees,
      feesTotal,
      interest,
      totalCost,
      monthlyOutflow: instalment + numberValue(monthlyFee),
    };
  }, [
    vehiclePrice,
    deposit,
    interestRate,
    term,
    balloonPercent,
    initiationFee,
    monthlyFee,
  ]);

  const chartData = [
    { name: "Vehicle price", value: numberValue(vehiclePrice) },
    { name: "Interest", value: calculations.interest },
    { name: "Fees", value: calculations.feesTotal },
  ].filter((item) => item.value > 0);

  const chartColors = ["#22c55e", "#38bdf8", "#f59e0b"];

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Car Finance", icon: CarFront },
    { label: "Property", icon: House },
    { label: "Affordability", icon: Wallet },
    { label: "Cash vs Finance", icon: ArrowLeftRight },
    { label: "Deal Battle", icon: Scale },
    { label: "Peek Scanner", icon: ScanSearch },
    { label: "Dealer Trick Checker", icon: ShieldCheck },
    { label: "Life After the Instalment", icon: Fuel },
    { label: "What If?", icon: GitCompareArrows },
    { label: "Financial X-Ray", icon: Activity },
    { label: "Saved Calculations", icon: Bookmark },
  ];

  const shareCalculation = () => {
    const message = [
      "🔎 REPAYPEEK — CAR FINANCE PEEK",
      "",
      `Vehicle price: ${money(vehiclePrice)}`,
      `Deposit: ${money(deposit)}`,
      `Amount financed: ${money(calculations.financed)}`,
      `Interest rate: ${interestRate}%`,
      `Term: ${term} months`,
      `Balloon payment: ${money(calculations.balloon)}`,
      "",
      `Estimated instalment: ${money(calculations.instalment)}/month`,
      `Monthly service fee: ${money(monthlyFee)}`,
      `Estimated monthly outflow: ${money(calculations.monthlyOutflow)}`,
      `Total interest: ${money(calculations.interest)}`,
      `Total fees: ${money(calculations.feesTotal)}`,
      `Total cost including deposit and balloon: ${money(calculations.totalCost)}`,
      "",
      "Peek before you pay. — RepayPeek",
      "Estimate only. Confirm the final figures with your finance provider.",
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const changePage = (page) => {
    setActivePage(page);
    setMobileOpen(false);
    setSaveMessage("");
    setSaveError("");
  };

  const handleSaveCalculation = async () => {
    const title = window.prompt(
      "Give this calculation a name:",
      "My car finance calculation"
    );

    if (title === null) return;

    if (!title.trim()) {
      setSaveError("Please enter a name for your calculation.");
      return;
    }

    setSaving(true);
    setSaveMessage("");
    setSaveError("");

    try {
      await saveCalculation({
        title: title.trim(),
        tool: "Car Finance",
        inputs: {
          vehiclePrice: numberValue(vehiclePrice),
          deposit: numberValue(deposit),
          interestRate: numberValue(interestRate),
          term: Number(term),
          balloonPercent: numberValue(balloonPercent),
          initiationFee: numberValue(initiationFee),
          monthlyFee: numberValue(monthlyFee),
        },
        results: {
          instalment: calculations.instalment,
          financed: calculations.financed,
          balloon: calculations.balloon,
          interest: calculations.interest,
          totalCost: calculations.totalCost,
          monthlyOutflow: calculations.monthlyOutflow,
        },
      });

      setSaveMessage("Calculation saved successfully!");
    } catch (error) {
      setSaveError(error.message || "Could not save your calculation.");
    } finally {
      setSaving(false);
    }
  };

  const handleLoadSavedCalculation = (item) => {
    const inputs = item.inputs || {};

    if (inputs.vehiclePrice === undefined) {
      setSaveError("This saved calculation does not contain car finance inputs.");
      return;
    }

    setVehiclePrice(numberValue(inputs.vehiclePrice));
    setDeposit(numberValue(inputs.deposit));
    setInterestRate(numberValue(inputs.interestRate));
    setTerm(Number(inputs.term) || 72);
    setBalloonPercent(numberValue(inputs.balloonPercent));
    setInitiationFee(numberValue(inputs.initiationFee));
    setMonthlyFee(numberValue(inputs.monthlyFee));

    setSaveMessage(`Loaded "${item.title}" successfully.`);
    setSaveError("");
    changePage("Car Finance");
  };

  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ScanSearch size={25} />
          </div>

          <div>
            <h2>
              Repay<span>Peek</span>
            </h2>
            <p>PEEK BEFORE YOU PAY</p>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? "active" : ""}`}
              onClick={() => changePage(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {activePage === label && <span className="active-dot" />}
            </button>
          ))}
        </nav>

        <div className="nav-scroll-controls">
          <button
            type="button"
            onClick={() => scrollNavigation(-1)}
            aria-label="Scroll navigation up"
            title="Scroll up"
          >
            <ChevronUp size={17} />
          </button>

          <button
            type="button"
            onClick={() => scrollNavigation(1)}
            aria-label="Scroll navigation down"
            title="Scroll down"
          >
            <ChevronDown size={17} />
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="trust-card">
            <ShieldCheck size={22} />
            <h3>Know your numbers.</h3>
            <p>Understand the full cost before you commit.</p>
          </div>

          <div className="sidebar-footer">
            <span className="online-dot" />
            Your money. Your decision.
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <span className="secure-label">
              <ShieldCheck size={15} /> Private workspace
            </span>
            <div className="user-avatar">RP</div>
          </div>
        </header>

        {activePage === "Dashboard" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Dashboard onNavigate={changePage} />
          </motion.div>
        ) : activePage === "Saved Calculations" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <SavedCalculations onLoad={handleLoadSavedCalculation} />
          </motion.div>
        ) : activePage === "Cash vs Finance" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <CashVsFinance />
          </motion.div>
        ) : activePage === "Financial X-Ray" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <FinancialXRay />
          </motion.div>
        ) : activePage === "What If?" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <WhatIfSimulator />
          </motion.div>
        ) : activePage === "Life After the Instalment" ? (
          <motion.div
            className="page-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <LifeAfterInstalment />
          </motion.div>
        ) : activePage === "Dealer Trick Checker" ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <DealerTrickChecker />
          </motion.div>
        ) : activePage === "Affordability" ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AffordabilityChecker />
          </motion.div>
        ) : activePage === "Property" ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <PropertyFinance />
          </motion.div>
        ) : activePage === "Deal Battle" ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <DealBattle />
          </motion.div>
        ) : activePage === "Peek Scanner" ? (
          <div className="page-content">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <PeekScanner />
            </motion.div>
          </div>
        ) : activePage === "Car Finance" ? (
          <div className="page-content">
            <motion.section
              className="page-heading"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" />
                  FINANCIAL INTELLIGENCE
                </div>

                <h1>
                  Car Finance <span>Peek.</span>
                </h1>

                <p>
                  See what your car will really cost — not just what the
                  salesperson says you'll pay monthly.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  className="share-button"
                  onClick={handleSaveCalculation}
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Calculation"}
                </button>

                <button className="share-button" onClick={shareCalculation}>
                  <Share2 size={17} /> Share my Peek
                </button>
              </div>
            </motion.section>

            {(saveMessage || saveError) && (
              <div
                role="status"
                style={{
                  marginBottom: "16px",
                  padding: "12px 15px",
                  borderRadius: "9px",
                  color: saveError ? "#fecaca" : "#bbf7d0",
                  background: saveError
                    ? "rgba(239,68,68,0.12)"
                    : "rgba(34,197,94,0.12)",
                  border: `1px solid ${
                    saveError
                      ? "rgba(239,68,68,0.3)"
                      : "rgba(34,197,94,0.3)"
                  }`,
                  fontSize: "13px",
                }}
              >
                {saveError || saveMessage}
              </div>
            )}

            <section className="summary-grid">
              <div className="summary-card highlight-card">
                <div className="summary-top">
                  <span>ESTIMATED MONTHLY INSTALMENT</span>
                  <div className="summary-icon">
                    <Wallet size={19} />
                  </div>
                </div>
                <h2>{money(calculations.instalment)}</h2>
                <p>Excludes monthly service fee</p>
              </div>

              <div className="summary-card">
                <div className="summary-top">
                  <span>AMOUNT FINANCED</span>
                  <div className="summary-icon">
                    <Calculator size={19} />
                  </div>
                </div>
                <h2>{money(calculations.financed)}</h2>
                <p>After your deposit</p>
              </div>

              <div className="summary-card">
                <div className="summary-top">
                  <span>TOTAL INTEREST</span>
                  <div className="summary-icon">
                    <TrendingUp size={19} />
                  </div>
                </div>
                <h2>{money(calculations.interest)}</h2>
                <p>Estimated interest over the term</p>
              </div>
            </section>

            <section className="calculator-layout">
              <div className="panel calculator-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Build your calculation</h2>
                    <p>Change the numbers to see how your deal changes.</p>
                  </div>
                  <div className="panel-icon">
                    <CarFront size={22} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label>VEHICLE PRICE (R)</label>
                    <input
                      type="number"
                      min="0"
                      value={vehiclePrice}
                      onChange={(e) =>
                        setVehiclePrice(numberValue(e.target.value))
                      }
                    />
                  </div>

                  <div className="field">
                    <label>DEPOSIT (R)</label>
                    <input
                      type="number"
                      min="0"
                      value={deposit}
                      onChange={(e) =>
                        setDeposit(numberValue(e.target.value))
                      }
                    />
                  </div>

                  <div className="field">
                    <label>INTEREST RATE (% PER YEAR)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={interestRate}
                      onChange={(e) =>
                        setInterestRate(numberValue(e.target.value))
                      }
                    />
                  </div>

                  <div className="field">
                    <label>REPAYMENT PERIOD</label>
                    <select
                      value={term}
                      onChange={(e) => setTerm(Number(e.target.value))}
                    >
                      <option value={12}>12 months</option>
                      <option value={24}>24 months</option>
                      <option value={36}>36 months</option>
                      <option value={48}>48 months</option>
                      <option value={60}>60 months</option>
                      <option value={72}>72 months</option>
                      <option value={84}>84 months</option>
                    </select>
                  </div>

                  <div className="field full-field">
                    <div className="range-heading">
                      <label>BALLOON PAYMENT</label>
                      <strong>{balloonPercent}%</strong>
                    </div>

                    <input
                      className="range-input"
                      type="range"
                      min="0"
                      max="40"
                      step="1"
                      value={balloonPercent}
                      onChange={(e) =>
                        setBalloonPercent(Number(e.target.value))
                      }
                    />

                    <div className="range-labels">
                      <span>No balloon</span>
                      <span>40% residual</span>
                    </div>

                    <p className="field-hint">
                      Estimated final payment: {money(calculations.balloon)}
                    </p>
                  </div>

                  <div className="field">
                    <label>INITIATION FEE (R)</label>
                    <input
                      type="number"
                      min="0"
                      value={initiationFee}
                      onChange={(e) =>
                        setInitiationFee(numberValue(e.target.value))
                      }
                    />
                  </div>

                  <div className="field">
                    <label>MONTHLY SERVICE FEE (R)</label>
                    <input
                      type="number"
                      min="0"
                      value={monthlyFee}
                      onChange={(e) =>
                        setMonthlyFee(numberValue(e.target.value))
                      }
                    />
                  </div>
                </div>

                {numberValue(deposit) > numberValue(vehiclePrice) && (
                  <div className="warning-message">
                    Your deposit is higher than the vehicle price. The
                    financed amount has been set to zero.
                  </div>
                )}

                <div className="calculation-note">
                  <Info size={17} />
                  <span>
                    This estimate assumes a fixed annual interest rate and
                    monthly repayments. Fees are shown separately and are not
                    added to the loan balance.
                  </span>
                </div>
              </div>

              <div className="right-column">
                <div className="panel result-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Your financial X-ray</h2>
                      <p>The full picture behind the instalment.</p>
                    </div>
                    <div className="panel-icon green-icon">
                      <ScanSearch size={21} />
                    </div>
                  </div>

                  <div className="total-cost">
                    <span>ESTIMATED TOTAL COST</span>
                    <h2>{money(calculations.totalCost)}</h2>
                    <p>Deposit + instalments + balloon + fees</p>
                  </div>

                  <div className="cost-list">
                    <div>
                      <span>Deposit</span>
                      <strong>{money(deposit)}</strong>
                    </div>

                    <div>
                      <span>Monthly instalments total</span>
                      <strong>{money(calculations.instalmentsTotal)}</strong>
                    </div>

                    <div>
                      <span>Balloon payment at the end</span>
                      <strong>{money(calculations.balloon)}</strong>
                    </div>

                    <div>
                      <span>Initiation + service fees</span>
                      <strong>{money(calculations.feesTotal)}</strong>
                    </div>

                    <div className="cost-total">
                      <span>Estimated total interest</span>
                      <strong>{money(calculations.interest)}</strong>
                    </div>
                  </div>

                  <button
                    className="share-full-button"
                    onClick={shareCalculation}
                  >
                    <Share2 size={17} /> Share calculation on WhatsApp
                  </button>
                </div>

                <div className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Where your money goes</h2>
                      <p>Vehicle price vs interest and fees.</p>
                    </div>
                  </div>

                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height={190}>
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={54}
                          outerRadius={78}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={chartColors[index % chartColors.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip formatter={(value) => money(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="chart-legend">
                    {chartData.map((item, index) => (
                      <div key={item.name}>
                        <span>
                          <i style={{ background: chartColors[index] }} />
                          {item.name}
                        </span>
                        <strong>{money(item.value)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="insight-banner">
              <div className="insight-symbol">
                <Info size={21} />
              </div>

              <div>
                <h3>Don't forget the real cost of owning a car.</h3>
                <p>
                  Insurance, fuel, maintenance, tyres and licensing are not
                  included in this finance estimate. Add them to your budget
                  before deciding what you can afford.
                </p>
              </div>
            </section>

            <p className="disclaimer">
              RepayPeek provides estimates for information purposes only.
              Actual finance offers may differ due to lender fees, credit
              profile, rate structure and other charges. This is not a credit
              approval or financial advice.
            </p>
          </div>
        ) : (
          <div className="page-content coming-page">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> REPAYPEEK WORKSPACE
            </div>

            <h1>{activePage}</h1>

            <div className="panel coming-panel">
              <div className="coming-icon">
                <ArrowUpRight size={28} />
              </div>

              <h2>This tool is coming next.</h2>

              <p>
                We're building RepayPeek one feature at a time. Your Car
                Finance calculator and Peek Scanner are ready to use.
              </p>

              <button
                className="share-full-button"
                onClick={() => changePage("Car Finance")}
              >
                Open Car Finance <ArrowUpRight size={17} />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
