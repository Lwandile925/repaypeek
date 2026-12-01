
import { useMemo, useState } from "react";
import {
  House,
  Wallet,
  TrendingUp,
  CalendarDays,
  Calculator,
  Info,
  PiggyBank,
  RotateCcw,
} from "lucide-react";
import "./PropertyFinance.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const numberValue = (value) => Math.max(0, Number(value) || 0);

const defaultValues = {
  price: 1500000,
  deposit: 150000,
  rate: 10.5,
  term: 240,
  extraPayment: 0,
  onceOffCosts: 0,
  monthlyFee: 69,
};

function calculateBond(values) {
  const price = numberValue(values.price);
  const deposit = Math.min(numberValue(values.deposit), price);
  const principal = Math.max(0, price - deposit);
  const annualRate = numberValue(values.rate);
  const monthlyRate = annualRate / 100 / 12;
  const term = Number(values.term);
  const extraPayment = numberValue(values.extraPayment);
  const monthlyFee = numberValue(values.monthlyFee);
  const onceOffCosts = numberValue(values.onceOffCosts);

  let standardInstalment = 0;

  if (term > 0) {
    if (monthlyRate === 0) {
      standardInstalment = principal / term;
    } else {
      standardInstalment =
        (principal * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -term));
    }
  }

  // Simulate monthly repayments to estimate the effect of extra payments.
  let balance = principal;
  let totalInterest = 0;
  let totalPrincipalPaid = 0;
  let actualInstalments = 0;
  let monthsToSettle = 0;
  let totalBondPayments = 0;

  const schedule = [];

  if (principal > 0 && term > 0) {
    for (let month = 1; month <= term && balance > 0.01; month++) {
      const interest = balance * monthlyRate;
      const paymentAvailable =
        standardInstalment + extraPayment;

      const payment = Math.min(
        balance + interest,
        paymentAvailable
      );

      const principalPaid = Math.min(
        balance,
        Math.max(0, payment - interest)
      );

      balance = Math.max(0, balance - principalPaid);
      totalInterest += interest;
      totalPrincipalPaid += principalPaid;
      totalBondPayments += payment;
      actualInstalments++;
      monthsToSettle = month;

      schedule.push({
        month,
        payment,
        interest,
        principalPaid,
        balance,
      });

      // Stop if the payment cannot reduce the balance.
      if (principalPaid <= 0 && balance > 0) {
        break;
      }
    }
  }

  const standardTotalPayments = standardInstalment * term;
  const standardInterest =
    Math.max(0, standardTotalPayments - principal);

  const totalMonthlyFees = monthlyFee * actualInstalments;
  const monthlyOutflow =
    standardInstalment + extraPayment + monthlyFee;

  const totalCost =
    deposit +
    totalBondPayments +
    totalMonthlyFees +
    onceOffCosts;

  const ltv = price > 0 ? (principal / price) * 100 : 0;

  const interestSaved = Math.max(
    0,
    standardInterest - totalInterest
  );

  const monthsSaved = Math.max(
    0,
    term - actualInstalments
  );

  return {
    price,
    deposit,
    principal,
    standardInstalment,
    extraPayment,
    monthlyFee,
    onceOffCosts,
    totalInterest,
    standardInterest,
    interestSaved,
    totalBondPayments,
    totalMonthlyFees,
    totalCost,
    monthlyOutflow,
    actualInstalments,
    monthsToSettle,
    monthsSaved,
    ltv,
    schedule,
    remainingBalance: balance,
  };
}

function PropertyFinance() {
  const [values, setValues] = useState({ ...defaultValues });

  const results = useMemo(
    () => calculateBond(values),
    [values]
  );

  const update = (field, value) => {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetCalculator = () => {
    setValues({ ...defaultValues });
  };

  const shareCalculation = () => {
    const message = [
      "🏡 REPAYPEEK — PROPERTY FINANCE PEEK",
      "",
      `Property price: ${money(results.price)}`,
      `Deposit: ${money(results.deposit)}`,
      `Bond amount: ${money(results.principal)}`,
      `Interest rate: ${values.rate}% per year`,
      `Repayment period: ${values.term} months`,
      "",
      `Estimated monthly bond instalment: ${money(results.standardInstalment)}`,
      `Additional monthly payment: ${money(results.extraPayment)}`,
      `Monthly service fee: ${money(results.monthlyFee)}`,
      `Estimated monthly outflow: ${money(results.monthlyOutflow)}`,
      "",
      `Estimated total interest: ${money(results.totalInterest)}`,
      `Estimated interest saved: ${money(results.interestSaved)}`,
      `Estimated settlement period: ${results.monthsToSettle} months`,
      `Once-off costs entered: ${money(results.onceOffCosts)}`,
      `Estimated total cost: ${money(results.totalCost)}`,
      "",
      "Peek before you pay. — RepayPeek",
      "Estimate only. Confirm all costs and terms with your bank and conveyancer.",
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const formatDuration = (months) => {
    if (months <= 0) return "Not available";

    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;

    if (years === 0) return `${remainingMonths} months`;
    if (remainingMonths === 0) return `${years} years`;

    return `${years} years, ${remainingMonths} months`;
  };

  const validCalculation =
    results.principal > 0 &&
    results.standardInstalment > 0 &&
    results.remainingBalance <= 0.01;

  return (
    <div className="page-content property-page">
      <section className="page-heading property-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            PROPERTY FINANCIAL INTELLIGENCE
          </div>

          <h1>
            Property Finance <span>Peek.</span>
          </h1>

          <p>
            Understand what buying a home could really cost you,
            before committing to a bond.
          </p>
        </div>

        <button
          className="property-reset-button"
          onClick={resetCalculator}
        >
          <RotateCcw size={16} />
          Reset calculator
        </button>
      </section>

      <section className="property-summary-grid">
        <div className="property-summary-card property-highlight">
          <div className="property-summary-top">
            <span>ESTIMATED MONTHLY BOND</span>
            <Wallet size={20} />
          </div>

          <h2>{money(results.standardInstalment)}</h2>
          <p>Before service fee and extra payments</p>
        </div>

        <div className="property-summary-card">
          <div className="property-summary-top">
            <span>LOAN AMOUNT</span>
            <House size={20} />
          </div>

          <h2>{money(results.principal)}</h2>
          <p>Property price less deposit</p>
        </div>

        <div className="property-summary-card">
          <div className="property-summary-top">
            <span>TOTAL INTEREST</span>
            <TrendingUp size={20} />
          </div>

          <h2>{money(results.totalInterest)}</h2>
          <p>Estimated interest over the actual repayment period</p>
        </div>
      </section>

      <section className="property-layout">
        <div className="property-panel">
          <div className="property-panel-heading">
            <div>
              <h2>Build your bond calculation</h2>
              <p>Enter the property and finance details.</p>
            </div>

            <div className="property-panel-icon">
              <Calculator size={22} />
            </div>
          </div>

          <div className="property-form-grid">
            <div className="property-field">
              <label>PROPERTY PRICE (R)</label>
              <input
                type="number"
                min="0"
                value={values.price}
                onChange={(e) => update("price", e.target.value)}
              />
            </div>

            <div className="property-field">
              <label>DEPOSIT (R)</label>
              <input
                type="number"
                min="0"
                value={values.deposit}
                onChange={(e) => update("deposit", e.target.value)}
              />
            </div>

            <div className="property-field">
              <label>INTEREST RATE (% PER YEAR)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={values.rate}
                onChange={(e) => update("rate", e.target.value)}
              />
            </div>

            <div className="property-field">
              <label>REPAYMENT PERIOD</label>
              <select
                value={values.term}
                onChange={(e) => update("term", Number(e.target.value))}
              >
                <option value={60}>5 years</option>
                <option value={120}>10 years</option>
                <option value={180}>15 years</option>
                <option value={240}>20 years</option>
                <option value={300}>25 years</option>
                <option value={360}>30 years</option>
              </select>
            </div>

            <div className="property-field property-full-field">
              <label>ADDITIONAL MONTHLY PAYMENT (R)</label>
              <input
                type="number"
                min="0"
                value={values.extraPayment}
                onChange={(e) => update("extraPayment", e.target.value)}
              />
              <p className="property-field-hint">
                Extra money paid towards your bond every month.
              </p>
            </div>

            <div className="property-field">
              <label>ONCE-OFF COSTS (R)</label>
              <input
                type="number"
                min="0"
                value={values.onceOffCosts}
                onChange={(e) => update("onceOffCosts", e.target.value)}
              />
              <p className="property-field-hint">
                Enter your own estimated transfer and legal costs.
              </p>
            </div>

            <div className="property-field">
              <label>MONTHLY SERVICE FEE (R)</label>
              <input
                type="number"
                min="0"
                value={values.monthlyFee}
                onChange={(e) => update("monthlyFee", e.target.value)}
              />
            </div>
          </div>

          {numberValue(values.deposit) > numberValue(values.price) && (
            <div className="property-warning">
              Your deposit is higher than the property price. The bond
              amount has been set to zero.
            </div>
          )}

          <div className="property-note">
            <Info size={17} />
            <span>
              The calculator assumes a fixed annual interest rate and
              monthly repayments. Extra payments are applied directly
              towards reducing the outstanding bond balance.
            </span>
          </div>
        </div>

        <div className="property-right-column">
          <div className="property-panel property-result-panel">
            <div className="property-panel-heading">
              <div>
                <h2>Your property X-ray</h2>
                <p>See the bigger financial picture.</p>
              </div>

              <div className="property-panel-icon property-green-icon">
                <PiggyBank size={22} />
              </div>
            </div>

            <div className="property-total-cost">
              <span>ESTIMATED TOTAL COST</span>
              <h2>{money(results.totalCost)}</h2>
              <p>
                Deposit + bond repayments + monthly fees + once-off costs
              </p>
            </div>

            <div className="property-cost-list">
              <div>
                <span>Property deposit</span>
                <strong>{money(results.deposit)}</strong>
              </div>

              <div>
                <span>Bond repayments</span>
                <strong>{money(results.totalBondPayments)}</strong>
              </div>

              <div>
                <span>Total bond interest</span>
                <strong>{money(results.totalInterest)}</strong>
              </div>

              <div>
                <span>Monthly service fees</span>
                <strong>{money(results.totalMonthlyFees)}</strong>
              </div>

              <div>
                <span>Once-off costs entered</span>
                <strong>{money(results.onceOffCosts)}</strong>
              </div>
            </div>

            <button
              className="property-share-button"
              onClick={shareCalculation}
            >
              Share property calculation on WhatsApp
            </button>
          </div>

          <div className="property-panel property-insight-panel">
            <div className="property-panel-heading">
              <div>
                <h2>Bond insights</h2>
                <p>How your repayment choices affect you.</p>
              </div>
              <CalendarDays size={21} color="#22c55e" />
            </div>

            <div className="property-insight-item">
              <span>Estimated settlement time</span>
              <strong>
                {validCalculation
                  ? formatDuration(results.monthsToSettle)
                  : "Not available"}
              </strong>
            </div>

            <div className="property-insight-item">
              <span>Loan-to-value ratio</span>
              <strong>{results.ltv.toFixed(1)}%</strong>
            </div>

            <div className="property-insight-item">
              <span>Monthly outflow with extras</span>
              <strong>{money(results.monthlyOutflow)}</strong>
            </div>

            <div className="property-insight-item property-savings">
              <span>Estimated interest saved</span>
              <strong>{money(results.interestSaved)}</strong>
            </div>

            <div className="property-insight-item property-savings">
              <span>Estimated months saved</span>
              <strong>{results.monthsSaved} months</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="property-extra-banner">
        <div className="property-extra-icon">
          <TrendingUp size={21} />
        </div>

        <div>
          <h3>Paying extra could make a big difference.</h3>
          <p>
            Additional payments can reduce the outstanding bond balance
            and the interest charged over time. The result assumes your
            bank applies the extra amount directly to your bond.
          </p>
        </div>
      </section>

      <div className="property-disclaimer">
        <Info size={17} />
        <p>
          RepayPeek provides estimates for information purposes only.
          This calculator does not include automatically estimated
          transfer duty, conveyancing fees, bond registration fees,
          insurance, rates, levies or maintenance. Enter your own
          once-off cost estimate. Actual bank offers and settlement
          figures may differ. This is not a credit approval or
          financial advice.
        </p>
      </div>
    </div>
  );
}

export default PropertyFinance;
