
import { useMemo, useState } from "react";
import {
  CarFront,
  Fuel,
  ShieldCheck,
  Wrench,
  CircleDollarSign,
  Calculator,
  RotateCcw,
  Wallet,
  TrendingUp,
} from "lucide-react";
import "./LifeAfterInstalment.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const initialValues = {
  instalment: 6500,
  insurance: 1200,
  monthlyKm: 1500,
  fuelConsumption: 7.5,
  fuelPrice: 23.50,
  maintenance: 500,
  tyres: 300,
  licence: 100,
  parking: 0,
  tolls: 0,
  income: 25000,
};

const fields = [
  {
    key: "instalment",
    label: "Monthly finance instalment",
    icon: CarFront,
    prefix: "R",
    step: "100",
    description: "Your monthly vehicle repayment",
  },
  {
    key: "insurance",
    label: "Monthly insurance",
    icon: ShieldCheck,
    prefix: "R",
    step: "50",
    description: "Comprehensive or third-party insurance",
  },
  {
    key: "monthlyKm",
    label: "Distance driven per month",
    icon: CarFront,
    suffix: "km",
    step: "100",
    description: "Your estimated monthly distance",
  },
  {
    key: "fuelConsumption",
    label: "Fuel consumption",
    icon: Fuel,
    suffix: "L/100 km",
    step: "0.1",
    description: "Your vehicle's average fuel consumption",
  },
  {
    key: "fuelPrice",
    label: "Fuel price per litre",
    icon: Fuel,
    prefix: "R",
    step: "0.10",
    description: "Enter the current price you pay",
  },
  {
    key: "maintenance",
    label: "Maintenance allowance",
    icon: Wrench,
    prefix: "R",
    step: "50",
    description: "Monthly amount set aside for servicing and repairs",
  },
  {
    key: "tyres",
    label: "Tyre allowance",
    icon: CarFront,
    prefix: "R",
    step: "50",
    description: "Monthly amount saved towards replacement tyres",
  },
  {
    key: "licence",
    label: "Licence and registration",
    icon: CircleDollarSign,
    prefix: "R",
    step: "10",
    description: "Monthly portion of your annual licence cost",
  },
  {
    key: "parking",
    label: "Parking",
    icon: Wallet,
    prefix: "R",
    step: "50",
    description: "Monthly parking expenses",
  },
  {
    key: "tolls",
    label: "Tolls",
    icon: Wallet,
    prefix: "R",
    step: "50",
    description: "Monthly toll expenses",
  },
  {
    key: "income",
    label: "Monthly take-home income",
    icon: TrendingUp,
    prefix: "R",
    step: "500",
    description: "Your income after deductions",
  },
];

export default function LifeAfterInstalment() {
  const [values, setValues] = useState(initialValues);

  const updateValue = (key, value) => {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const results = useMemo(() => {
    const fuelLitres =
      (values.monthlyKm * values.fuelConsumption) / 100;

    const fuelCost = fuelLitres * values.fuelPrice;

    const monthlyOwnershipCost =
      values.instalment +
      values.insurance +
      fuelCost +
      values.maintenance +
      values.tyres +
      values.licence +
      values.parking +
      values.tolls;

    const annualOwnershipCost = monthlyOwnershipCost * 12;

    const incomePercentage =
      values.income > 0
        ? (monthlyOwnershipCost / values.income) * 100
        : 0;

    const remainingIncome = values.income - monthlyOwnershipCost;

    return {
      fuelLitres,
      fuelCost,
      monthlyOwnershipCost,
      annualOwnershipCost,
      incomePercentage,
      remainingIncome,
    };
  }, [values]);

  const reset = () => setValues(initialValues);

  const shareResults = () => {
    const message = [
      "🚘 RepayPeek | Life After the Instalment",
      "",
      `Finance instalment: ${money(values.instalment)}`,
      `Insurance: ${money(values.insurance)}`,
      `Fuel: ${money(results.fuelCost)}`,
      `Maintenance: ${money(values.maintenance)}`,
      `Tyres: ${money(values.tyres)}`,
      `Licence: ${money(values.licence)}`,
      `Parking: ${money(values.parking)}`,
      `Tolls: ${money(values.tolls)}`,
      "",
      `Total monthly ownership cost: ${money(results.monthlyOwnershipCost)}`,
      `Annual ownership cost: ${money(results.annualOwnershipCost)}`,
      `Share of income: ${results.incomePercentage.toFixed(1)}%`,
      "",
      "Peek before you pay. | RepayPeek",
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const costItems = [
    { label: "Finance instalment", value: values.instalment },
    { label: "Insurance", value: values.insurance },
    { label: "Fuel", value: results.fuelCost },
    { label: "Maintenance", value: values.maintenance },
    { label: "Tyres", value: values.tyres },
    { label: "Licence", value: values.licence },
    { label: "Parking", value: values.parking },
    { label: "Tolls", value: values.tolls },
  ];

  const percentage =
    values.income > 0
      ? Math.min(results.incomePercentage, 100)
      : 0;

  return (
    <div className="lai-page">
      <div className="lai-heading">
        <div>
          <div className="lai-eyebrow">
            <CarFront size={16} />
            REPAYPEEK OWNERSHIP CHECK
          </div>
          <h1>Life After the Instalment</h1>
          <p>
            Your car costs more than its monthly repayment.
            See what owning it really costs you.
          </p>
        </div>

        <button className="lai-reset" onClick={reset}>
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div className="lai-results-grid">
        <div className="lai-main-result">
          <div className="lai-result-label">
            <Wallet size={17} />
            TOTAL MONTHLY OWNERSHIP COST
          </div>

          <div className="lai-total">
            {money(results.monthlyOwnershipCost)}
          </div>

          <p>
            This is your estimated monthly cost of keeping
            and using your vehicle.
          </p>

          <div className="lai-result-divider" />

          <div className="lai-mini-results">
            <div>
              <span>Annual cost</span>
              <strong>{money(results.annualOwnershipCost)}</strong>
            </div>
            <div>
              <span>Fuel per month</span>
              <strong>{money(results.fuelCost)}</strong>
            </div>
          </div>
        </div>

        <div className="lai-income-card">
          <div className="lai-income-icon">
            <TrendingUp size={20} />
          </div>

          <span className="lai-small-label">
            COST AS A SHARE OF YOUR INCOME
          </span>

          <div className="lai-income-percentage">
            {values.income > 0
              ? `${results.incomePercentage.toFixed(1)}%`
              : "—"}
          </div>

          <div className="lai-progress-track">
            <div
              className="lai-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="lai-income-bottom">
            <span>Monthly income</span>
            <strong>{money(values.income)}</strong>
          </div>

          <div className="lai-income-bottom">
            <span>Income remaining</span>
            <strong
              className={
                results.remainingIncome < 0 ? "lai-negative" : "lai-positive"
              }
            >
              {money(results.remainingIncome)}
            </strong>
          </div>

          <p className="lai-income-note">
            This is a budgeting estimate, not a lender affordability
            assessment.
          </p>
        </div>
      </div>

      <div className="lai-content-grid">
        <section className="lai-input-panel">
          <div className="lai-section-heading">
            <div>
              <h2>Your monthly expenses</h2>
              <p>Enter your own figures for a more accurate estimate.</p>
            </div>
            <Calculator size={21} />
          </div>

          <div className="lai-fields">
            {fields.map((field) => {
              const Icon = field.icon;

              return (
                <label className="lai-field" key={field.key}>
                  <span className="lai-field-label">
                    <Icon size={16} />
                    {field.label}
                  </span>

                  <span className="lai-input-wrap">
                    {field.prefix && (
                      <span className="lai-input-affix">
                        {field.prefix}
                      </span>
                    )}

                    <input
                      type="number"
                      min="0"
                      step={field.step}
                      value={values[field.key]}
                      onChange={(event) =>
                        updateValue(
                          field.key,
                          Math.max(0, Number(event.target.value) || 0)
                        )
                      }
                    />

                    {field.suffix && (
                      <span className="lai-input-affix">
                        {field.suffix}
                      </span>
                    )}
                  </span>

                  <small>{field.description}</small>
                </label>
              );
            })}
          </div>

          <button className="lai-share-button" onClick={shareResults}>
            <Wallet size={17} />
            Share my ownership costs
          </button>
        </section>

        <section className="lai-breakdown-panel">
          <div className="lai-section-heading">
            <div>
              <h2>Cost breakdown</h2>
              <p>Where your money goes every month.</p>
            </div>
            <CircleDollarSign size={21} />
          </div>

          <div className="lai-cost-list">
            {costItems.map((item) => {
              const share =
                results.monthlyOwnershipCost > 0
                  ? (item.value / results.monthlyOwnershipCost) * 100
                  : 0;

              return (
                <div className="lai-cost-item" key={item.label}>
                  <div className="lai-cost-top">
                    <span>{item.label}</span>
                    <strong>{money(item.value)}</strong>
                  </div>

                  <div className="lai-cost-track">
                    <div
                      className="lai-cost-fill"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lai-fuel-info">
            <Fuel size={19} />
            <div>
              <strong>Fuel usage estimate</strong>
              <p>
                Approximately {results.fuelLitres.toFixed(1)} litres
                per month.
              </p>
            </div>
          </div>

          <div className="lai-total-row">
            <span>Total monthly cost</span>
            <strong>{money(results.monthlyOwnershipCost)}</strong>
          </div>

          <div className="lai-total-row lai-annual-row">
            <span>Total yearly cost</span>
            <strong>{money(results.annualOwnershipCost)}</strong>
          </div>
        </section>
      </div>

      <div className="lai-insight">
        <ShieldCheck size={22} />
        <div>
          <strong>Look beyond the instalment.</strong>
          <p>
            A vehicle with a low monthly repayment can still be expensive
            once fuel, insurance, maintenance and other costs are included.
            Use realistic figures and update them as your expenses change.
          </p>
        </div>
      </div>

      <p className="lai-disclaimer">
        Disclaimer: RepayPeek provides estimates for budgeting purposes.
        Fuel costs are calculated using your entered distance, fuel
        consumption and fuel price. Maintenance, tyres, insurance,
        licensing, parking and tolls are based on your own estimates.
        This is not financial advice or a credit approval assessment.
      </p>
    </div>
  );
}
