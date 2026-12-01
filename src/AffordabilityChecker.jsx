
import { useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  CarFront,
  House,
  RotateCcw,
  Info,
} from "lucide-react";
import "./AffordabilityChecker.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const positive = (value) => Math.max(0, Number(value) || 0);

function AffordabilityChecker() {
  const [financeType, setFinanceType] = useState("Car");

  const [income, setIncome] = useState(25000);
  const [otherIncome, setOtherIncome] = useState(0);

  const [livingExpenses, setLivingExpenses] = useState(9000);
  const [existingDebt, setExistingDebt] = useState(2500);

  const [repayment, setRepayment] = useState(5500);
  const [ownershipCosts, setOwnershipCosts] = useState(2500);

  const results = useMemo(() => {
    const monthlyIncome = positive(income) + positive(otherIncome);

    const expenses = positive(livingExpenses);
    const debt = positive(existingDebt);
    const proposed = positive(repayment);
    const extraCosts = positive(ownershipCosts);

    const totalCommitments =
      expenses + debt + proposed + extraCosts;

    const remaining = monthlyIncome - totalCommitments;

    const debtCommitments = debt + proposed;

    const debtRatio =
      monthlyIncome > 0
        ? (debtCommitments / monthlyIncome) * 100
        : 0;

    const totalCostRatio =
      monthlyIncome > 0
        ? (totalCommitments / monthlyIncome) * 100
        : 0;

    const remainingRatio =
      monthlyIncome > 0
        ? (remaining / monthlyIncome) * 100
        : 0;

    let status = "high";
    let statusTitle = "High financial pressure";
    let statusDescription =
      "Your current figures suggest that this commitment could put pressure on your monthly budget.";

    if (monthlyIncome <= 0) {
      statusTitle = "Add your income";
      statusDescription =
        "Enter your monthly income to calculate your affordability estimate.";
    } else if (remaining >= monthlyIncome * 0.2 && debtRatio <= 35) {
      status = "good";
      statusTitle = "Looks manageable";
      statusDescription =
        "Your estimated budget leaves a reasonable amount after the expenses and finance commitment entered.";
    } else if (remaining >= monthlyIncome * 0.1 && debtRatio <= 45) {
      status = "tight";
      statusTitle = "Your budget could be tight";
      statusDescription =
        "You may be able to manage this commitment, but unexpected expenses could put pressure on your budget.";
    }

    if (remaining < 0 && monthlyIncome > 0) {
      status = "high";
      statusTitle = "You are over budget";
      statusDescription =
        "Your expenses and proposed commitment are higher than your monthly income.";
    }

    return {
      monthlyIncome,
      totalCommitments,
      remaining,
      debtRatio,
      totalCostRatio,
      remainingRatio,
      status,
      statusTitle,
      statusDescription,
    };
  }, [
    income,
    otherIncome,
    livingExpenses,
    existingDebt,
    repayment,
    ownershipCosts,
  ]);

  const resetValues = () => {
    setIncome(25000);
    setOtherIncome(0);
    setLivingExpenses(9000);
    setExistingDebt(2500);
    setRepayment(5500);
    setOwnershipCosts(2500);
    setFinanceType("Car");
  };

  const shareResults = () => {
    const message = [
      "🔎 REPAYPEEK — AFFORDABILITY PEEK",
      "",
      `Finance type: ${financeType}`,
      `Monthly income: ${money(results.monthlyIncome)}`,
      `Living expenses: ${money(livingExpenses)}`,
      `Existing debt: ${money(existingDebt)}`,
      `Proposed repayment: ${money(repayment)}`,
      `Additional ownership costs: ${money(ownershipCosts)}`,
      "",
      `Total monthly commitments: ${money(results.totalCommitments)}`,
      `Estimated money remaining: ${money(results.remaining)}`,
      `Debt commitment ratio: ${results.debtRatio.toFixed(1)}%`,
      `Overall budget used: ${results.totalCostRatio.toFixed(1)}%`,
      "",
      `Assessment: ${results.statusTitle}`,
      "",
      "Peek before you pay. — RepayPeek",
      "This is an estimate, not a credit approval.",
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const updateNumber = (setter) => (event) => {
    setter(event.target.value);
  };

  return (
    <div className="page-content affordability-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            FINANCIAL HEALTH CHECK
          </div>

          <h1>
            Affordability <span>Peek.</span>
          </h1>

          <p>
            Find out how much room your budget has before taking on
            another financial commitment.
          </p>
        </div>

        <button
          className="afford-reset"
          onClick={resetValues}
          type="button"
        >
          <RotateCcw size={16} />
          Reset figures
        </button>
      </section>

      <div className="afford-type-panel">
        <div>
          <h3>What are you planning to finance?</h3>
          <p>Choose the type of commitment you want to assess.</p>
        </div>

        <div className="afford-type-options">
          <button
            type="button"
            className={financeType === "Car" ? "selected" : ""}
            onClick={() => setFinanceType("Car")}
          >
            <CarFront size={19} />
            Car finance
          </button>

          <button
            type="button"
            className={financeType === "Property" ? "selected" : ""}
            onClick={() => setFinanceType("Property")}
          >
            <House size={19} />
            Home finance
          </button>
        </div>
      </div>

      <div className="afford-layout">
        <section className="panel afford-input-panel">
          <div className="panel-heading">
            <div>
              <h2>Your monthly finances</h2>
              <p>Enter your take-home income and monthly expenses.</p>
            </div>
            <div className="panel-icon">
              <Wallet size={21} />
            </div>
          </div>

          <div className="afford-section-label">
            <span>01</span>
            INCOME
          </div>

          <div className="afford-fields">
            <div className="field">
              <label>MONTHLY TAKE-HOME INCOME (R)</label>
              <input
                type="number"
                min="0"
                value={income}
                onChange={updateNumber(setIncome)}
              />
              <small>Your income after tax and deductions.</small>
            </div>

            <div className="field">
              <label>OTHER MONTHLY INCOME (R)</label>
              <input
                type="number"
                min="0"
                value={otherIncome}
                onChange={updateNumber(setOtherIncome)}
              />
              <small>Include reliable additional income.</small>
            </div>
          </div>

          <div className="afford-section-label">
            <span>02</span>
            CURRENT COMMITMENTS
          </div>

          <div className="afford-fields">
            <div className="field">
              <label>MONTHLY LIVING EXPENSES (R)</label>
              <input
                type="number"
                min="0"
                value={livingExpenses}
                onChange={updateNumber(setLivingExpenses)}
              />
              <small>Food, rent, electricity, transport and other costs.</small>
            </div>

            <div className="field">
              <label>EXISTING MONTHLY DEBT (R)</label>
              <input
                type="number"
                min="0"
                value={existingDebt}
                onChange={updateNumber(setExistingDebt)}
              />
              <small>Other loans, credit cards and repayments.</small>
            </div>
          </div>

          <div className="afford-section-label">
            <span>03</span>
            NEW FINANCE COMMITMENT
          </div>

          <div className="afford-fields">
            <div className="field">
              <label>ESTIMATED MONTHLY {financeType.toUpperCase()} REPAYMENT (R)</label>
              <input
                type="number"
                min="0"
                value={repayment}
                onChange={updateNumber(setRepayment)}
              />
              <small>Your proposed monthly instalment.</small>
            </div>

            <div className="field">
              <label>ADDITIONAL MONTHLY OWNERSHIP COSTS (R)</label>
              <input
                type="number"
                min="0"
                value={ownershipCosts}
                onChange={updateNumber(setOwnershipCosts)}
              />
              <small>
                {financeType === "Car"
                  ? "Insurance, fuel, maintenance and licensing."
                  : "Rates, levies, insurance and maintenance."}
              </small>
            </div>
          </div>

          <div className="afford-input-note">
            <Info size={17} />
            <span>
              Use realistic monthly amounts. Do not count the same
              expense twice.
            </span>
          </div>
        </section>

        <div className="afford-results-column">
          <section className={`panel afford-verdict ${results.status}`}>
            <div className="afford-verdict-top">
              <div>
                <span className="afford-overline">YOUR AFFORDABILITY RESULT</span>
                <h2>{results.statusTitle}</h2>
              </div>

              <div className="afford-verdict-icon">
                {results.status === "good" ? (
                  <CheckCircle2 size={25} />
                ) : results.status === "tight" ? (
                  <AlertTriangle size={25} />
                ) : (
                  <ShieldCheck size={25} />
                )}
              </div>
            </div>

            <p>{results.statusDescription}</p>

            <div className="afford-status-footer">
              <span>Assessment based on your figures</span>
              <strong>
                {results.status === "good"
                  ? "Manageable"
                  : results.status === "tight"
                  ? "Needs attention"
                  : "High pressure"}
              </strong>
            </div>
          </section>

          <section className="panel afford-balance-panel">
            <div className="panel-heading">
              <div>
                <h2>Your monthly balance</h2>
                <p>What remains after all entered commitments.</p>
              </div>
              <div className="panel-icon green-icon">
                <TrendingUp size={21} />
              </div>
            </div>

            <div className="afford-remaining">
              <span>ESTIMATED MONEY LEFT</span>
              <h2 className={results.remaining < 0 ? "negative" : ""}>
                {money(results.remaining)}
              </h2>
              <p>Per month after the costs entered above</p>
            </div>

            <div className="afford-breakdown">
              <div>
                <span>Total monthly income</span>
                <strong>{money(results.monthlyIncome)}</strong>
              </div>

              <div>
                <span>Living expenses</span>
                <strong>{money(livingExpenses)}</strong>
              </div>

              <div>
                <span>Existing debt</span>
                <strong>{money(existingDebt)}</strong>
              </div>

              <div>
                <span>New finance repayment</span>
                <strong>{money(repayment)}</strong>
              </div>

              <div>
                <span>Ownership costs</span>
                <strong>{money(ownershipCosts)}</strong>
              </div>

              <div className="afford-total-row">
                <span>Total monthly commitments</span>
                <strong>{money(results.totalCommitments)}</strong>
              </div>
            </div>

            <button
              className="share-full-button"
              onClick={shareResults}
              type="button"
            >
              Share my affordability result
            </button>
          </section>

          <section className="panel afford-ratios-panel">
            <div className="panel-heading">
              <div>
                <h2>Financial pressure indicators</h2>
                <p>See how your income is being used.</p>
              </div>
            </div>

            <div className="afford-ratio">
              <div className="afford-ratio-heading">
                <span>Debt commitment ratio</span>
                <strong>{results.debtRatio.toFixed(1)}%</strong>
              </div>
              <div className="afford-progress">
                <div
                  style={{
                    width: `${Math.min(100, results.debtRatio)}%`,
                  }}
                />
              </div>
              <small>
                Existing debt plus proposed repayment, as a share of income.
              </small>
            </div>

            <div className="afford-ratio">
              <div className="afford-ratio-heading">
                <span>Overall budget used</span>
                <strong>{results.totalCostRatio.toFixed(1)}%</strong>
              </div>
              <div className="afford-progress">
                <div
                  style={{
                    width: `${Math.min(100, results.totalCostRatio)}%`,
                  }}
                />
              </div>
              <small>
                All entered expenses and commitments, as a share of income.
              </small>
            </div>

            <div className="afford-ratio">
              <div className="afford-ratio-heading">
                <span>Income remaining</span>
                <strong>{results.remainingRatio.toFixed(1)}%</strong>
              </div>
              <div className="afford-progress">
                <div
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, results.remainingRatio)
                    )}%`,
                  }}
                />
              </div>
              <small>Percentage of income left after entered costs.</small>
            </div>
          </section>
        </div>
      </div>

      <section className="afford-insight">
        <div className="afford-insight-icon">
          <ShieldCheck size={22} />
        </div>
        <div>
          <h3>Leave room for unexpected expenses.</h3>
          <p>
            A repayment may look affordable on paper, but emergencies,
            rate increases and changes in income can affect your budget.
            Consider keeping an emergency savings buffer.
          </p>
        </div>
      </section>

      <p className="disclaimer afford-disclaimer">
        RepayPeek provides an educational affordability estimate based
        on the figures you enter. The assessment categories are general
        budgeting guides, not lender rules. Banks and finance providers
        use their own affordability assessments and credit criteria.
        This tool does not guarantee credit approval and is not
        financial advice.
      </p>
    </div>
  );
}

export default AffordabilityChecker;
