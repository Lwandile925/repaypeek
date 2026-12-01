
import { useMemo, useState } from "react";
import {
  Activity,
  Banknote,
  CalendarDays,
  CircleDollarSign,
  Info,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
  Legend,
} from "recharts";
import "./FinancialXRay.css";

const initialValues = {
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
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const preciseMoney = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const safeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
};

function analyseDeal(values) {
  const price = safeNumber(values.vehiclePrice);
  const deposit = Math.min(safeNumber(values.deposit), price);
  const principal = Math.max(0, price - deposit);
  const annualRate = safeNumber(values.interestRate);
  const rate = annualRate / 1200;
  const months = Math.max(1, Math.min(360, Math.round(safeNumber(values.term))));
  const balloonPercent = Math.min(100, safeNumber(values.balloonPercent));
  const balloon = principal * balloonPercent / 100;
  const initiationFee = safeNumber(values.initiationFee);
  const monthlyFee = safeNumber(values.monthlyFee);

  let instalment = 0;

  if (principal > 0) {
    if (rate === 0) {
      instalment = (principal - balloon) / months;
    } else {
      const discountedBalloon = balloon / Math.pow(1 + rate, months);
      instalment =
        ((principal - discountedBalloon) * rate) /
        (1 - Math.pow(1 + rate, -months));
    }
  }

  let balance = principal;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  let cumulativeInstalments = 0;
  const monthlySchedule = [];

  for (let month = 1; month <= months; month += 1) {
    const openingBalance = balance;
    const interest = openingBalance * rate;
    let principalPaid = instalment - interest;

    if (month === months) {
      principalPaid = Math.max(0, openingBalance - balloon);
    }

    principalPaid = Math.min(openingBalance, Math.max(0, principalPaid));
    balance = Math.max(0, openingBalance - principalPaid);

    cumulativeInterest += interest;
    cumulativePrincipal += principalPaid;
    cumulativeInstalments += instalment;

    monthlySchedule.push({
      month,
      openingBalance,
      interest,
      principalPaid,
      instalment,
      closingBalance: balance,
      cumulativeInterest,
      cumulativePrincipal,
    });
  }

  const totalInterest = cumulativeInterest;
  const totalInstalments = instalment * months;
  const serviceFees = monthlyFee * months;
  const totalFees = initiationFee + serviceFees;
  const totalCost =
    deposit + totalInstalments + balloon + totalFees;

  const yearly = [];

  for (let year = 0; year < Math.ceil(months / 12); year += 1) {
    const entries = monthlySchedule.slice(year * 12, (year + 1) * 12);
    if (!entries.length) continue;

    const interest = entries.reduce((sum, entry) => sum + entry.interest, 0);
    const principalPaid = entries.reduce(
      (sum, entry) => sum + entry.principalPaid,
      0
    );

    yearly.push({
      year: `Year ${year + 1}`,
      interest,
      principal: principalPaid,
      balance: entries[entries.length - 1].closingBalance,
      total: interest + principalPaid,
    });
  }

  const balanceHistory = [
    { month: "Start", balance: principal },
    ...monthlySchedule
      .filter((entry) => entry.month % 6 === 0 || entry.month === months)
      .map((entry) => ({
        month: `M${entry.month}`,
        balance: entry.closingBalance,
      })),
  ];

  const principalAndInterest = principal + totalInterest;
  const interestShare =
    principalAndInterest > 0
      ? (totalInterest / principalAndInterest) * 100
      : 0;

  return {
    price,
    deposit,
    principal,
    annualRate,
    months,
    balloon,
    instalment,
    totalInstalments,
    totalInterest,
    serviceFees,
    initiationFee,
    totalFees,
    totalCost,
    monthlyFee,
    monthlyOutflow: instalment + monthlyFee,
    principalAndInterest,
    interestShare,
    yearly,
    balanceHistory,
    monthlySchedule,
  };
}

function MetricCard({ icon: Icon, label, value, note, accent }) {
  return (
    <div className={`xray-metric-card ${accent ? "xray-accent-card" : ""}`}>
      <div className="xray-metric-top">
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export default function FinancialXRay() {
  const [values, setValues] = useState({ ...initialValues });

  const result = useMemo(() => analyseDeal(values), [values]);

  const update = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const reset = () => setValues({ ...initialValues });

  const chartTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
      <div className="xray-tooltip">
        <strong>{label}</strong>
        {payload.map((item) => (
          <div key={item.dataKey}>
            {item.name}: {money(item.value)}
          </div>
        ))}
      </div>
    );
  };

  const costParts = [
    { label: "Deposit", amount: result.deposit },
    { label: "Vehicle amount financed", amount: result.principal },
    { label: "Interest", amount: result.totalInterest },
    { label: "Balloon payment", amount: result.balloon },
    { label: "Initiation fee", amount: result.initiationFee },
    { label: "Service fees", amount: result.serviceFees },
  ];

  const costTotal = costParts.reduce((sum, part) => sum + part.amount, 0);

  return (
    <div className="xray-page">
      <header className="xray-header">
        <div>
          <span className="xray-eyebrow">REPAYPEEK / DEAL ANALYSIS</span>
          <h1>Financial <span>X-Ray.</span></h1>
          <p>
            Look beneath the monthly instalment. Understand the complete
            financial picture of your vehicle finance agreement.
          </p>
        </div>
        <div className="xray-header-icon">
          <Activity size={31} />
        </div>
      </header>

      <section className="xray-input-panel">
        <div className="xray-section-heading">
          <div>
            <span className="xray-eyebrow">YOUR FINANCE DETAILS</span>
            <h2>Enter your deal</h2>
            <p>Use your finance quotation or estimated figures.</p>
          </div>
          <button className="xray-reset" onClick={reset}>Reset figures</button>
        </div>

        <div className="xray-input-grid">
          <label>
            Vehicle price (R)
            <input
              type="number"
              min="0"
              value={values.vehiclePrice}
              onChange={(e) => update("vehiclePrice", e.target.value)}
            />
          </label>
          <label>
            Deposit (R)
            <input
              type="number"
              min="0"
              value={values.deposit}
              onChange={(e) => update("deposit", e.target.value)}
            />
          </label>
          <label>
            Annual interest rate (%)
            <input
              type="number"
              min="0"
              step="0.01"
              value={values.interestRate}
              onChange={(e) => update("interestRate", e.target.value)}
            />
          </label>
          <label>
            Finance term (months)
            <input
              type="number"
              min="1"
              max="360"
              value={values.term}
              onChange={(e) => update("term", e.target.value)}
            />
          </label>
          <label>
            Balloon payment (%)
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={values.balloonPercent}
              onChange={(e) => update("balloonPercent", e.target.value)}
            />
          </label>
          <label>
            Initiation fee (R)
            <input
              type="number"
              min="0"
              value={values.initiationFee}
              onChange={(e) => update("initiationFee", e.target.value)}
            />
          </label>
          <label>
            Monthly service fee (R)
            <input
              type="number"
              min="0"
              value={values.monthlyFee}
              onChange={(e) => update("monthlyFee", e.target.value)}
            />
          </label>
        </div>
      </section>

      {result.principal <= 0 && (
        <div className="xray-warning">
          Your deposit covers the full vehicle price. Enter a deposit below
          the vehicle price to analyse a financed amount.
        </div>
      )}

      <section className="xray-total-banner">
        <div>
          <span className="xray-eyebrow">THE FULL FINANCIAL PICTURE</span>
          <p>Estimated total amount you will pay</p>
          <h2>{money(result.totalCost)}</h2>
          <small>
            Includes deposit, instalments, balloon payment and finance fees.
          </small>
        </div>
        <div className="xray-total-icon">
          <CircleDollarSign size={34} />
        </div>
      </section>

      <section className="xray-metrics-grid">
        <MetricCard
          icon={Wallet}
          label="Monthly instalment"
          value={money(result.instalment)}
          note="Before monthly service fee"
          accent
        />
        <MetricCard
          icon={Banknote}
          label="Total interest"
          value={money(result.totalInterest)}
          note={`${result.interestShare.toFixed(1)}% of principal plus interest`}
        />
        <MetricCard
          icon={TrendingUp}
          label="Total finance fees"
          value={money(result.totalFees)}
          note="Initiation and monthly service fees"
        />
        <MetricCard
          icon={CalendarDays}
          label="Finance period"
          value={`${result.months} months`}
          note={`${(result.months / 12).toFixed(1)} years`}
        />
      </section>

      <section className="xray-chart-grid">
        <div className="xray-panel">
          <div className="xray-panel-heading">
            <div>
              <h3>How your total cost is made up</h3>
              <p>Each part contributes to the final amount you pay.</p>
            </div>
          </div>

          <div className="xray-cost-breakdown">
            {costParts.map((part) => {
              const percentage = costTotal > 0
                ? (part.amount / costTotal) * 100
                : 0;

              return (
                <div className="xray-cost-item" key={part.label}>
                  <div className="xray-cost-label">
                    <span>{part.label}</span>
                    <strong>{money(part.amount)}</strong>
                  </div>
                  <div className="xray-progress-track">
                    <div
                      className="xray-progress-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <small>{percentage.toFixed(1)}% of total cost</small>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xray-panel">
          <div className="xray-panel-heading">
            <div>
              <h3>Your remaining loan balance</h3>
              <p>Estimated balance as the months pass.</p>
            </div>
          </div>

          <div className="xray-chart">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={result.balanceHistory}>
                <defs>
                  <linearGradient id="xrayBalanceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#263449" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis
                  stroke="#94a3b8"
                  tickFormatter={(value) => `R${Math.round(value / 1000)}k`}
                  width={65}
                />
                <Tooltip formatter={(value) => money(value)} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Outstanding balance"
                  stroke="#22c55e"
                  fill="url(#xrayBalanceFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="xray-panel xray-yearly-panel">
        <div className="xray-panel-heading">
          <div>
            <h3>Where your repayments go each year</h3>
            <p>Estimated interest versus the amount reducing your loan.</p>
          </div>
        </div>

        <div className="xray-chart">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={result.yearly}>
              <CartesianGrid stroke="#263449" strokeDasharray="3 3" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis
                stroke="#94a3b8"
                tickFormatter={(value) => `R${Math.round(value / 1000)}k`}
                width={65}
              />
              <Tooltip content={chartTooltip} />
              <Legend />
              <Bar
                dataKey="principal"
                name="Principal repaid"
                stackId="repayment"
                fill="#22c55e"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="interest"
                name="Interest paid"
                stackId="repayment"
                fill="#38bdf8"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="xray-panel xray-summary-panel">
        <div className="xray-panel-heading">
          <div>
            <h3>Finance agreement summary</h3>
            <p>A breakdown of the figures behind your agreement.</p>
          </div>
        </div>

        <div className="xray-summary-list">
          <div><span>Vehicle price</span><strong>{money(result.price)}</strong></div>
          <div><span>Deposit paid upfront</span><strong>{money(result.deposit)}</strong></div>
          <div><span>Amount financed</span><strong>{money(result.principal)}</strong></div>
          <div><span>Total monthly instalments</span><strong>{money(result.totalInstalments)}</strong></div>
          <div><span>Total interest over term</span><strong>{money(result.totalInterest)}</strong></div>
          <div><span>Balloon payment at the end</span><strong>{money(result.balloon)}</strong></div>
          <div><span>Initiation fee</span><strong>{money(result.initiationFee)}</strong></div>
          <div><span>Service fees over term</span><strong>{money(result.serviceFees)}</strong></div>
          <div className="xray-summary-total">
            <span>Total estimated cost</span>
            <strong>{money(result.totalCost)}</strong>
          </div>
        </div>
      </section>

      <section className="xray-balloon-notice">
        <Info size={20} />
        <div>
          <strong>Remember the balloon payment.</strong>
          <p>
            Your estimated final balloon payment is {preciseMoney(result.balloon)}.
            It is separate from your monthly instalments and remains payable
            at the end of the finance term.
          </p>
        </div>
      </section>

      <p className="xray-disclaimer">
        RepayPeek provides estimates for educational purposes. This analysis
        assumes a fixed annual interest rate, monthly repayments and fees
        entered separately. Actual lender calculations and settlement
        amounts may differ. This is not a finance quotation, credit approval
        or financial advice.
      </p>
    </div>
  );
}
