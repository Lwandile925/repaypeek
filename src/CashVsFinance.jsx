
import { useMemo, useState } from "react";
import {
  Banknote,
  CarFront,
  TrendingUp,
  Wallet,
  Info,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import "./CashVsFinance.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const numberValue = (value) => Math.max(0, Number(value) || 0);

function calculateInstalment(principal, annualRate, months, balloon) {
  if (months <= 0 || principal <= 0) return 0;

  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) {
    return Math.max(0, (principal - balloon) / months);
  }

  const discountedBalloon =
    balloon / Math.pow(1 + monthlyRate, months);

  const denominator =
    1 - Math.pow(1 + monthlyRate, -months);

  return Math.max(
    0,
    ((principal - discountedBalloon) * monthlyRate) / denominator
  );
}

function futureValueOfMonthlyPayments(payment, monthlyRate, months) {
  if (months <= 0) return 0;

  if (monthlyRate === 0) {
    return payment * months;
  }

  return (
    payment *
    ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate)
  );
}

export default function CashVsFinance() {
  const [vehiclePrice, setVehiclePrice] = useState(350000);
  const [deposit, setDeposit] = useState(50000);
  const [interestRate, setInterestRate] = useState(11.75);
  const [term, setTerm] = useState(72);
  const [balloonPercent, setBalloonPercent] = useState(20);
  const [initiationFee, setInitiationFee] = useState(1207.5);
  const [monthlyFee, setMonthlyFee] = useState(69);
  const [investmentReturn, setInvestmentReturn] = useState(8);

  const results = useMemo(() => {
    const price = numberValue(vehiclePrice);
    const actualDeposit = Math.min(numberValue(deposit), price);
    const financedAmount = Math.max(0, price - actualDeposit);
    const months = Math.max(1, Number(term) || 1);

    const balloon =
      financedAmount * (numberValue(balloonPercent) / 100);

    const instalment = calculateInstalment(
      financedAmount,
      numberValue(interestRate),
      months,
      balloon
    );

    const monthlyServiceFees = numberValue(monthlyFee);
    const totalInstalments = instalment * months;
    const totalServiceFees = monthlyServiceFees * months;
    const totalFinanceCost =
      actualDeposit +
      numberValue(initiationFee) +
      totalInstalments +
      totalServiceFees +
      balloon;

    const extraCostOfFinance = totalFinanceCost - price;

    // Assumes the cash buyer invests the monthly finance payment
    // they avoid paying.
    const monthlyInvestmentRate =
      numberValue(investmentReturn) / 100 / 12;

    const cashInvestmentValue = futureValueOfMonthlyPayments(
      instalment + monthlyServiceFees,
      monthlyInvestmentRate,
      months
    );

    // Assumes the financed buyer invests the money not used
    // for the upfront vehicle payment and initiation fee.
    const retainedCash = Math.max(
      0,
      price - actualDeposit - numberValue(initiationFee)
    );

    const financedInvestmentBeforeBalloon =
      retainedCash *
      Math.pow(1 + monthlyInvestmentRate, months);

    const financedInvestmentValue = Math.max(
      0,
      financedInvestmentBeforeBalloon - balloon
    );

    const cashAdvantage =
      cashInvestmentValue - financedInvestmentValue;

    let verdict = "Both options are close";
    let verdictDescription =
      "Based on these assumptions, neither option has a large projected advantage.";

    if (cashAdvantage > 1000) {
      verdict = "Cash purchase comes out ahead";
      verdictDescription =
        "The cash buyer's projected investment balance is higher at the end of the term.";
    } else if (cashAdvantage < -1000) {
      verdict = "Financing comes out ahead";
      verdictDescription =
        "Keeping the upfront money invested produces a higher projected balance in this scenario.";
    }

    return {
      price,
      actualDeposit,
      financedAmount,
      balloon,
      instalment,
      monthlyOutflow: instalment + monthlyServiceFees,
      totalInstalments,
      totalServiceFees,
      totalFinanceCost,
      extraCostOfFinance,
      retainedCash,
      cashInvestmentValue,
      financedInvestmentBeforeBalloon,
      financedInvestmentValue,
      cashAdvantage,
      verdict,
      verdictDescription,
    };
  }, [
    vehiclePrice,
    deposit,
    interestRate,
    term,
    balloonPercent,
    initiationFee,
    monthlyFee,
    investmentReturn,
  ]);

  const updateNumber = (setter) => (event) => {
    setter(numberValue(event.target.value));
  };

  return (
    <div className="cash-finance-page">
      <section className="cf-header">
        <div>
          <div className="cf-eyebrow">
            <span className="cf-eyebrow-dot" />
            REPAYPEEK FINANCIAL COMPARISON
          </div>

          <h1>
            Cash vs <span>Finance.</span>
          </h1>

          <p>
            Should you pay for your car upfront or finance it and
            keep your money available? Compare both scenarios.
          </p>
        </div>

        <div className="cf-header-icon">
          <ArrowRightLeft size={27} />
        </div>
      </section>

      <section className="cf-summary-grid">
        <div className="cf-summary-card">
          <div className="cf-summary-label">
            <Banknote size={18} />
            CASH PURCHASE
          </div>
          <h2>{money(results.price)}</h2>
          <p>Vehicle paid for upfront</p>
        </div>

        <div className="cf-summary-card cf-highlight">
          <div className="cf-summary-label">
            <Wallet size={18} />
            FINANCE MONTHLY OUTFLOW
          </div>
          <h2>{money(results.monthlyOutflow)}</h2>
          <p>Instalment plus monthly service fee</p>
        </div>

        <div className="cf-summary-card">
          <div className="cf-summary-label">
            <TrendingUp size={18} />
            EXTRA FINANCE COST
          </div>
          <h2>{money(results.extraCostOfFinance)}</h2>
          <p>Finance cost compared with cash price</p>
        </div>
      </section>

      <section className="cf-main-grid">
        <div className="cf-panel">
          <div className="cf-panel-heading">
            <div>
              <h2>Set your numbers</h2>
              <p>Use the figures from the vehicle offer.</p>
            </div>
            <CarFront size={23} />
          </div>

          <div className="cf-fields">
            <div className="cf-field">
              <label>VEHICLE PRICE (R)</label>
              <input
                type="number"
                min="0"
                value={vehiclePrice}
                onChange={updateNumber(setVehiclePrice)}
              />
            </div>

            <div className="cf-field">
              <label>FINANCE DEPOSIT (R)</label>
              <input
                type="number"
                min="0"
                value={deposit}
                onChange={updateNumber(setDeposit)}
              />
            </div>

            <div className="cf-field">
              <label>ANNUAL INTEREST RATE (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={interestRate}
                onChange={updateNumber(setInterestRate)}
              />
            </div>

            <div className="cf-field">
              <label>REPAYMENT PERIOD</label>
              <select
                value={term}
                onChange={(event) => setTerm(Number(event.target.value))}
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

            <div className="cf-field cf-full-field">
              <div className="cf-range-heading">
                <label>BALLOON PAYMENT</label>
                <strong>{balloonPercent}%</strong>
              </div>

              <input
                type="range"
                min="0"
                max="40"
                step="1"
                value={balloonPercent}
                onChange={(event) =>
                  setBalloonPercent(Number(event.target.value))
                }
              />

              <div className="cf-range-labels">
                <span>No balloon</span>
                <span>40% balloon</span>
              </div>

              <p className="cf-hint">
                Estimated final payment: {money(results.balloon)}
              </p>
            </div>

            <div className="cf-field">
              <label>INITIATION FEE (R)</label>
              <input
                type="number"
                min="0"
                value={initiationFee}
                onChange={updateNumber(setInitiationFee)}
              />
            </div>

            <div className="cf-field">
              <label>MONTHLY SERVICE FEE (R)</label>
              <input
                type="number"
                min="0"
                value={monthlyFee}
                onChange={updateNumber(setMonthlyFee)}
              />
            </div>

            <div className="cf-field cf-full-field">
              <label>ASSUMED ANNUAL INVESTMENT RETURN (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={investmentReturn}
                onChange={updateNumber(setInvestmentReturn)}
              />
              <p className="cf-hint">
                This is an assumption, not a guaranteed return.
              </p>
            </div>
          </div>

          {numberValue(deposit) > numberValue(vehiclePrice) && (
            <div className="cf-warning">
              Your deposit is higher than the vehicle price. The
              calculator has limited it to the vehicle price.
            </div>
          )}

          <div className="cf-note">
            <Info size={17} />
            <span>
              The investment return is used to compare the possible
              growth of money kept or invested. Actual returns can
              be lower, higher or negative.
            </span>
          </div>
        </div>

        <div className="cf-panel cf-results-panel">
          <div className="cf-panel-heading">
            <div>
              <h2>Your comparison</h2>
              <p>Estimated costs over {term} months.</p>
            </div>
            <TrendingUp size={23} />
          </div>

          <div className="cf-option">
            <div className="cf-option-title">
              <Banknote size={19} />
              <strong>Option 1: Pay cash</strong>
            </div>
            <div className="cf-option-row">
              <span>Upfront vehicle payment</span>
              <strong>{money(results.price)}</strong>
            </div>
            <div className="cf-option-row">
              <span>Finance interest</span>
              <strong>{money(0)}</strong>
            </div>
            <div className="cf-option-row">
              <span>Finance fees</span>
              <strong>{money(0)}</strong>
            </div>
            <div className="cf-option-total">
              <span>Vehicle purchase cost</span>
              <strong>{money(results.price)}</strong>
            </div>
          </div>

          <div className="cf-option">
            <div className="cf-option-title">
              <Wallet size={19} />
              <strong>Option 2: Finance</strong>
            </div>
            <div className="cf-option-row">
              <span>Deposit</span>
              <strong>{money(results.actualDeposit)}</strong>
            </div>
            <div className="cf-option-row">
              <span>Monthly instalments total</span>
              <strong>{money(results.totalInstalments)}</strong>
            </div>
            <div className="cf-option-row">
              <span>Balloon payment</span>
              <strong>{money(results.balloon)}</strong>
            </div>
            <div className="cf-option-row">
              <span>Initiation and service fees</span>
              <strong>
                {money(numberValue(initiationFee) + results.totalServiceFees)}
              </strong>
            </div>
            <div className="cf-option-total">
              <span>Total finance cost</span>
              <strong>{money(results.totalFinanceCost)}</strong>
            </div>
          </div>

          <div className="cf-investment-comparison">
            <h3>Projected investment balances</h3>
            <p>
              At the end of the repayment period, using your assumed
              investment return.
            </p>

            <div className="cf-option-row">
              <span>Cash buyer invests monthly savings</span>
              <strong>{money(results.cashInvestmentValue)}</strong>
            </div>

            <div className="cf-option-row">
              <span>Finance buyer invests retained cash, after balloon</span>
              <strong>{money(results.financedInvestmentValue)}</strong>
            </div>

            <div className="cf-option-total">
              <span>Difference in projected investments</span>
              <strong>
                {money(Math.abs(results.cashAdvantage))}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="cf-verdict">
        <div className="cf-verdict-icon">
          {results.cashAdvantage > 1000 ? (
            <CheckCircle2 size={25} />
          ) : results.cashAdvantage < -1000 ? (
            <TrendingUp size={25} />
          ) : (
            <AlertCircle size={25} />
          )}
        </div>

        <div>
          <span>REPAYPEEK COMPARISON RESULT</span>
          <h2>{results.verdict}</h2>
          <p>{results.verdictDescription}</p>
        </div>
      </section>

      <section className="cf-disclaimer">
        <Info size={17} />
        <p>
          This is an illustrative comparison, not financial advice.
          It assumes the cash buyer invests the monthly finance
          payments they avoid, while the finance buyer invests the
          upfront money they retain. The finance buyer's balloon
          payment is deducted from their projected investment balance.
          It assumes the same vehicle value in both cases and excludes
          tax, investment fees, inflation, depreciation and other
          ownership costs. Investment returns are not guaranteed.
          Check actual finance and investment terms before deciding.
        </p>
      </section>
    </div>
  );
}
