
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
  TrendingDown,
  TrendingUp,
  Info,
} from "lucide-react";
import "./WhatIfSimulator.css";

const initialDeal = {
  vehiclePrice: 350000,
  deposit: 50000,
  interestRate: 11.75,
  term: 72,
  balloonPercent: 20,
  initiationFee: 1207.5,
  monthlyFee: 69,
};

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

function calculateDeal(deal) {
  const price = numberValue(deal.vehiclePrice);
  const deposit = Math.min(numberValue(deal.deposit), price);
  const principal = Math.max(0, price - deposit);
  const annualRate = numberValue(deal.interestRate);
  const monthlyRate = annualRate / 100 / 12;
  const months = Math.max(1, Math.round(numberValue(deal.term)));
  const balloonPercent = Math.min(100, numberValue(deal.balloonPercent));
  const balloon = principal * (balloonPercent / 100);

  let instalment = 0;

  if (principal > 0) {
    if (monthlyRate === 0) {
      instalment = (principal - balloon) / months;
    } else {
      const discountedBalloon =
        balloon / Math.pow(1 + monthlyRate, months);

      instalment =
        ((principal - discountedBalloon) * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -months));
    }
  }

  const totalInstalments = instalment * months;
  const totalInterest = Math.max(
    0,
    totalInstalments + balloon - principal
  );
  const initiationFee = numberValue(deal.initiationFee);
  const monthlyFees = numberValue(deal.monthlyFee) * months;
  const totalCost =
    deposit +
    totalInstalments +
    balloon +
    initiationFee +
    monthlyFees;

  return {
    price,
    deposit,
    principal,
    balloon,
    instalment,
    months,
    totalInstalments,
    totalInterest,
    initiationFee,
    monthlyFees,
    totalCost,
    monthlyOutflow: instalment + numberValue(deal.monthlyFee),
  };
}

function DealInputs({ title, deal, onChange, accent = false }) {
  const update = (field, value) => {
    onChange((previous) => ({ ...previous, [field]: value }));
  };

  return (
    <section className={`whatif-input-card ${accent ? "scenario-card" : ""}`}>
      <div className="whatif-card-heading">
        <div>
          <span className="whatif-eyebrow">
            {accent ? "ALTERNATIVE SCENARIO" : "BASELINE"}
          </span>
          <h3>{title}</h3>
        </div>
        <SlidersHorizontal size={21} />
      </div>

      <div className="whatif-fields">
        <label className="whatif-field">
          <span>Vehicle price (R)</span>
          <input
            type="number"
            min="0"
            value={deal.vehiclePrice}
            onChange={(e) => update("vehiclePrice", e.target.value)}
          />
        </label>

        <label className="whatif-field">
          <span>Deposit (R)</span>
          <input
            type="number"
            min="0"
            value={deal.deposit}
            onChange={(e) => update("deposit", e.target.value)}
          />
        </label>

        <label className="whatif-field">
          <span>Annual interest rate (%)</span>
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={deal.interestRate}
            onChange={(e) => update("interestRate", e.target.value)}
          />
        </label>

        <label className="whatif-field">
          <span>Term (months)</span>
          <input
            type="number"
            min="1"
            max="360"
            value={deal.term}
            onChange={(e) => update("term", e.target.value)}
          />
        </label>

        <label className="whatif-field">
          <span>Balloon payment (%)</span>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={deal.balloonPercent}
            onChange={(e) => update("balloonPercent", e.target.value)}
          />
        </label>

        <label className="whatif-field">
          <span>Initiation fee (R)</span>
          <input
            type="number"
            min="0"
            value={deal.initiationFee}
            onChange={(e) => update("initiationFee", e.target.value)}
          />
        </label>

        <label className="whatif-field full-field">
          <span>Monthly service fee (R)</span>
          <input
            type="number"
            min="0"
            value={deal.monthlyFee}
            onChange={(e) => update("monthlyFee", e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}

function ResultCard({ label, value, difference, lowerIsBetter = true }) {
  const hasDifference = Number.isFinite(difference);
  const improved = lowerIsBetter ? difference < 0 : difference > 0;

  return (
    <div className="whatif-result-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {hasDifference && Math.abs(difference) > 0.005 && (
        <small className={improved ? "positive-change" : "negative-change"}>
          {difference > 0 ? "+" : ""}
          {money(difference)} compared with current deal
        </small>
      )}
      {hasDifference && Math.abs(difference) <= 0.005 && (
        <small className="neutral-change">No difference</small>
      )}
    </div>
  );
}

export default function WhatIfSimulator() {
  const [currentDeal, setCurrentDeal] = useState({ ...initialDeal });
  const [scenarioDeal, setScenarioDeal] = useState({ ...initialDeal });

  const current = useMemo(
    () => calculateDeal(currentDeal),
    [currentDeal]
  );

  const scenario = useMemo(
    () => calculateDeal(scenarioDeal),
    [scenarioDeal]
  );

  const monthlyDifference =
    scenario.monthlyOutflow - current.monthlyOutflow;

  const interestDifference =
    scenario.totalInterest - current.totalInterest;

  const totalDifference =
    scenario.totalCost - current.totalCost;

  const scenarioSaves = totalDifference < -0.005;
  const scenarioCostsMore = totalDifference > 0.005;

  const applyPreset = (type) => {
    setScenarioDeal((previous) => {
      const next = { ...previous };

      if (type === "deposit") {
        next.deposit = Math.min(
          numberValue(currentDeal.vehiclePrice),
          numberValue(currentDeal.deposit) + 30000
        );
      }

      if (type === "rate") {
        next.interestRate = Math.max(
          0,
          numberValue(currentDeal.interestRate) - 1
        );
      }

      if (type === "term") {
        next.term = 60;
      }

      if (type === "balloon") {
        next.balloonPercent = 0;
      }

      return next;
    });
  };

  const resetScenario = () => {
    setScenarioDeal({ ...currentDeal });
  };

  const copySummary = () => {
    const summary = [
      "RepayPeek — What If? Comparison",
      "",
      `Current monthly instalment: ${money(current.instalment)}`,
      `Alternative monthly instalment: ${money(scenario.instalment)}`,
      `Current total cost: ${money(current.totalCost)}`,
      `Alternative total cost: ${money(scenario.totalCost)}`,
      `Difference in total cost: ${money(totalDifference)}`,
      `Alternative balloon payment: ${money(scenario.balloon)}`,
      "",
      "These are estimates, not a finance approval or quotation.",
    ].join("\n");

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(summary)
        .then(() => window.alert("Comparison copied."))
        .catch(() => window.alert("Unable to copy the comparison."));
    } else {
      window.alert(summary);
    }
  };

  const validCurrent = current.principal > 0 && current.instalment >= 0;
  const validScenario = scenario.principal > 0 && scenario.instalment >= 0;

  return (
    <div className="whatif-page">
      <div className="whatif-header">
        <div>
          <span className="whatif-eyebrow">REP A Y PEEK / FINANCE LAB</span>
          <h1>What If?</h1>
          <p>
            Change the numbers before you sign. See how a different deposit,
            interest rate, term or balloon payment affects your deal.
          </p>
        </div>
        <div className="whatif-header-icon">
          <SlidersHorizontal size={30} />
        </div>
      </div>

      <div className="whatif-presets">
        <div className="whatif-presets-heading">
          <div>
            <h3>Try a quick experiment</h3>
            <p>Apply an idea to your alternative scenario.</p>
          </div>
        </div>

        <div className="whatif-preset-buttons">
          <button onClick={() => applyPreset("deposit")}>
            <Wallet size={16} /> Increase deposit by R30k
          </button>
          <button onClick={() => applyPreset("rate")}>
            <TrendingDown size={16} /> Reduce rate by 1%
          </button>
          <button onClick={() => applyPreset("term")}>
            <ArrowDown size={16} /> Try 60 months
          </button>
          <button onClick={() => applyPreset("balloon")}>
            <CheckCircle2 size={16} /> Remove balloon
          </button>
        </div>
      </div>

      <div className="whatif-deal-grid">
        <DealInputs
          title="Current deal"
          deal={currentDeal}
          onChange={setCurrentDeal}
        />
        <DealInputs
          title="What if I change it?"
          deal={scenarioDeal}
          onChange={setScenarioDeal}
          accent
        />
      </div>

      <div className="whatif-comparison-heading">
        <div>
          <span className="whatif-eyebrow">YOUR RESULTS</span>
          <h2>Let's compare the deals</h2>
          <p>All figures are estimates based on the details entered above.</p>
        </div>
        <button className="whatif-reset" onClick={resetScenario}>
          <RotateCcw size={16} /> Reset scenario
        </button>
      </div>

      {(!validCurrent || !validScenario) && (
        <div className="whatif-warning">
          Please enter a vehicle price and deposit that leave an amount to finance.
        </div>
      )}

      <div className="whatif-results-grid">
        <ResultCard
          label="Current monthly instalment"
          value={money(current.instalment)}
        />
        <ResultCard
          label="Alternative monthly instalment"
          value={money(scenario.instalment)}
          difference={monthlyDifference}
        />
        <ResultCard
          label="Current total interest"
          value={money(current.totalInterest)}
        />
        <ResultCard
          label="Alternative total interest"
          value={money(scenario.totalInterest)}
          difference={interestDifference}
        />
      </div>

      <div className="whatif-verdict">
        <div className="whatif-verdict-icon">
          {scenarioSaves ? (
            <TrendingDown size={25} />
          ) : scenarioCostsMore ? (
            <TrendingUp size={25} />
          ) : (
            <CheckCircle2 size={25} />
          )}
        </div>

        <div className="whatif-verdict-content">
          <span className="whatif-eyebrow">THE BIG PICTURE</span>
          <h3>
            {scenarioSaves
              ? "Your alternative deal costs less"
              : scenarioCostsMore
                ? "Your alternative deal costs more"
                : "Both deals cost about the same"}
          </h3>
          <p>
            {scenarioSaves
              ? `The alternative scenario is estimated to save ${money(Math.abs(totalDifference))} over the full deal.`
              : scenarioCostsMore
                ? `The alternative scenario is estimated to cost ${money(Math.abs(totalDifference))} more over the full deal.`
                : "Changing these figures makes almost no difference to the estimated total cost."}
          </p>
        </div>

        <div className="whatif-verdict-amount">
          <span>{scenarioSaves ? "Estimated saving" : "Total cost difference"}</span>
          <strong className={scenarioSaves ? "positive-change" : scenarioCostsMore ? "negative-change" : ""}>
            {money(Math.abs(totalDifference))}
          </strong>
        </div>
      </div>

      <section className="whatif-cost-section">
        <div className="whatif-section-heading">
          <div>
            <h3>Total cost breakdown</h3>
            <p>Compare what you pay over the full finance term.</p>
          </div>
        </div>

        <div className="whatif-cost-table-wrap">
          <table className="whatif-cost-table">
            <thead>
              <tr>
                <th>Cost item</th>
                <th>Current deal</th>
                <th>Alternative</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Deposit</td>
                <td>{money(current.deposit)}</td>
                <td>{money(scenario.deposit)}</td>
              </tr>
              <tr>
                <td>Amount financed</td>
                <td>{money(current.principal)}</td>
                <td>{money(scenario.principal)}</td>
              </tr>
              <tr>
                <td>Monthly instalment</td>
                <td>{money(current.instalment)}</td>
                <td>{money(scenario.instalment)}</td>
              </tr>
              <tr>
                <td>Total instalments</td>
                <td>{money(current.totalInstalments)}</td>
                <td>{money(scenario.totalInstalments)}</td>
              </tr>
              <tr>
                <td>Total interest</td>
                <td>{money(current.totalInterest)}</td>
                <td>{money(scenario.totalInterest)}</td>
              </tr>
              <tr>
                <td>Balloon payment</td>
                <td>{money(current.balloon)}</td>
                <td>{money(scenario.balloon)}</td>
              </tr>
              <tr>
                <td>Initiation fee</td>
                <td>{money(current.initiationFee)}</td>
                <td>{money(scenario.initiationFee)}</td>
              </tr>
              <tr>
                <td>Service fees over term</td>
                <td>{money(current.monthlyFees)}</td>
                <td>{money(scenario.monthlyFees)}</td>
              </tr>
              <tr className="whatif-total-row">
                <td>Total estimated cost</td>
                <td>{money(current.totalCost)}</td>
                <td>{money(scenario.totalCost)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="whatif-balloon-grid">
        <div className="whatif-balloon-card">
          <span>Current deal balloon</span>
          <strong>{money(current.balloon)}</strong>
          <small>Due at the end of {current.months} months.</small>
        </div>
        <div className="whatif-balloon-card">
          <span>Alternative balloon</span>
          <strong>{money(scenario.balloon)}</strong>
          <small>Due at the end of {scenario.months} months.</small>
        </div>
      </div>

      <button className="whatif-share-button" onClick={copySummary}>
        Copy comparison summary
      </button>

      <div className="whatif-disclaimer">
        <Info size={18} />
        <p>
          <strong>Important:</strong> These calculations are estimates using
          a fixed annual interest rate and the inputs you provide. Actual
          finance agreements may use different fee, rate and repayment
          structures. A balloon payment remains payable at the end of the
          term and is not included in the monthly instalment. This tool is
          not a credit approval or financial advice.
        </p>
      </div>
    </div>
  );
}
