
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Wallet,
  RotateCcw,
  Info,
} from "lucide-react";
import "./DealerTrickChecker.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function DealerTrickChecker() {
  const [price, setPrice] = useState("350000");
  const [deposit, setDeposit] = useState("50000");
  const [monthly, setMonthly] = useState("6500");
  const [rate, setRate] = useState("13.5");
  const [benchmarkRate, setBenchmarkRate] = useState("11.75");
  const [term, setTerm] = useState("72");
  const [balloon, setBalloon] = useState("20");
  const [initiationFee, setInitiationFee] = useState("1207.50");
  const [monthlyFee, setMonthlyFee] = useState("69");

  const result = useMemo(() => {
    const vehiclePrice = Number(price);
    const depositAmount = Number(deposit);
    const monthlyPayment = Number(monthly);
    const interestRate = Number(rate);
    const benchmark = Number(benchmarkRate);
    const months = Number(term);
    const balloonPercent = Number(balloon);
    const onceOffFee = Number(initiationFee);
    const serviceFee = Number(monthlyFee);

    const values = [
      vehiclePrice,
      depositAmount,
      monthlyPayment,
      interestRate,
      benchmark,
      months,
      balloonPercent,
      onceOffFee,
      serviceFee,
    ];

    if (
      values.some((value) => !Number.isFinite(value)) ||
      vehiclePrice <= 0 ||
      depositAmount < 0 ||
      depositAmount >= vehiclePrice ||
      monthlyPayment <= 0 ||
      interestRate < 0 ||
      benchmark < 0 ||
      months <= 0 ||
      balloonPercent < 0 ||
      balloonPercent > 100 ||
      onceOffFee < 0 ||
      serviceFee < 0
    ) {
      return { valid: false, findings: [] };
    }

    const financedAmount = vehiclePrice - depositAmount;
    const balloonAmount = vehiclePrice * (balloonPercent / 100);
    const totalMonthlyFees = serviceFee * months;
    const totalInstalments = monthlyPayment * months;
    const totalPaid =
      depositAmount +
      totalInstalments +
      balloonAmount +
      onceOffFee+
       totalMonthlyFees;

    const findings = [];

    if (interestRate > benchmark + 1) {
      findings.push({
        level: "warning",
        title: "Interest rate is above your benchmark",
        detail: `The quoted rate is ${interestRate.toFixed(
          2
        )}% compared with your benchmark of ${benchmark.toFixed(
          2
        )}%. Ask the dealer whether a better rate is available.`,
      });
    } else if (interestRate > benchmark) {
      findings.push({
        level: "notice",
        title: "Interest rate is slightly above your benchmark",
        detail:
          "Compare offers from other lenders before accepting this rate.",
      });
    }

    if (balloonPercent >= 30) {
      findings.push({
        level: "warning",
        title: "Large balloon payment",
        detail: `Your estimated balloon is ${money(
          balloonAmount
        )}. You may still owe this amount when the agreement ends.`,
      });
    } else if (balloonPercent > 0) {
      findings.push({
        level: "notice",
        title: "Balloon payment included",
        detail: `Your estimated balloon is ${money(
          balloonAmount
        )}. Remember to plan how you will settle or refinance it.`,
      });
    }

    if (months > 72) {
      findings.push({
        level: "warning",
        title: "Long repayment term",
        detail:
          "A term longer than 72 months can increase the total interest paid and keep you in debt for longer.",
      });
    } else if (months >= 72) {
      findings.push({
        level: "notice",
        title: "Six-year repayment term",
        detail:
          "Check the total amount payable, not only the monthly instalment.",
      });
    }

    if (onceOffFee > 1500) {
      findings.push({
        level: "warning",
        title: "Check the initiation fee",
        detail: `The entered initiation fee is ${money(
          onceOffFee
        )}. Ask for a written breakdown and verify which fees apply.`,
      });
    }

    if (serviceFee > 100) {
      findings.push({
        level: "notice",
        title: "Monthly service fee is worth checking",
        detail: `At ${money(
          serviceFee
        )} per month, these fees add up to ${money(
          totalMonthlyFees
        )} over the full term.`,
      });
    }

    if (depositAmount / vehiclePrice < 0.05) {
      findings.push({
        level: "notice",
        title: "Small deposit",
        detail:
          "A small deposit means you are financing most of the vehicle price. This can increase your total borrowing cost.",
      });
    }

    if (monthlyPayment / financedAmount > 0.035) {
      findings.push({
        level: "notice",
        title: "Check the instalment against the finance amount",
        detail:
          "Your monthly instalment is relatively high compared with the amount being financed. Confirm the rate, term and fees on the written quote.",
      });
    }

    if (totalPaid > vehiclePrice * 1.5) {
      findings.push({
        level: "warning",
        title: "Total cost is substantially above the vehicle price",
        detail: `You could pay approximately ${money(
          totalPaid
        )} including the deposit, instalments, balloon and initiation fee. This excludes running costs and may exclude other charges.`,
      });
    }

    if (findings.length === 0) {
      findings.push({
        level: "good",
        title: "No major warning signs from these checks",
        detail:
          "The figures did not trigger the checks in this tool. Still read the full finance agreement and compare other offers.",
      });
    }

    const warningCount = findings.filter(
      (item) => item.level === "warning"
    ).length;

    const noticeCount = findings.filter(
      (item) => item.level === "notice"
    ).length;

    let status = "Low concern";
    if (warningCount >= 2) status = "High concern";
    else if (warningCount === 1 || noticeCount >= 2)
      status = "Review this deal";

    return {
      valid: true,
      findings,
      status,
      warningCount,
      noticeCount,
      financedAmount,
      balloonAmount,
      totalMonthlyFees,
      totalInstalments,
      totalPaid,
    };
  }, [
    price,
    deposit,
    monthly,
    rate,
    benchmarkRate,
    term,
    balloon,
    initiationFee,
    monthlyFee,
  ]);

  const reset = () => {
    setPrice("350000");
    setDeposit("50000");
    setMonthly("6500");
    setRate("13.5");
    setBenchmarkRate("11.75");
    setTerm("72");
    setBalloon("20");
    setInitiationFee("1207.50");
    setMonthlyFee("69");
  };

  const shareResult = () => {
    if (!result.valid) return;

    const message = [
      "RepayPeek Dealer Trick Checker",
      `Result: ${result.status}`,
      `Vehicle price: ${money(price)}`,
      `Monthly instalment: ${money(monthly)}`,
      `Interest rate: ${rate}%`,
      `Term: ${term} months`,
      `Balloon: ${balloon}%`,
      `Estimated total paid: ${money(result.totalPaid)}`,
      "",
      "Peek before you pay.",
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="page-content dealer-checker">
      <div className="page-heading">
        <div>
          <span className="eyebrow">REPAYPEEK INVESTIGATION TOOL</span>
          <h1>Dealer Trick Checker</h1>
          <p>
            Check the numbers behind a vehicle finance offer before
            you sign.
          </p>
        </div>
        <div className="dealer-heading-icon">
          <ShieldCheck size={27} />
        </div>
      </div>

      <div className="dealer-intro panel">
        <div className="dealer-intro-icon">
          <Info size={22} />
        </div>
        <div>
          <h3>Don't judge a deal by the instalment alone.</h3>
          <p>
            Enter the figures from your quotation. RepayPeek will
            highlight items worth checking and estimate what the
            agreement could cost.
          </p>
        </div>
      </div>

      <div className="dealer-checker-grid">
        <section className="panel dealer-input-panel">
          <div className="panel-heading">
            <div className="panel-icon green-icon">
              <Wallet size={19} />
            </div>
            <div>
              <h2>Enter your deal</h2>
              <p>Use the figures from your dealer quotation.</p>
            </div>
          </div>

          <div className="dealer-fields">
            <div className="field">
              <label>Vehicle price (R)</label>
              <input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>

            <div className="field">
              <label>Deposit (R)</label>
              <input type="number" min="0" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </div>

            <div className="field">
              <label>Monthly instalment (R)</label>
              <input type="number" min="1" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
            </div>

            <div className="field">
              <label>Quoted interest rate (%)</label>
              <input type="number" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
            </div>

            <div className="field">
              <label>Your comparison rate (%)</label>
              <input type="number" min="0" step="0.01" value={benchmarkRate} onChange={(e) => setBenchmarkRate(e.target.value)} />
              <small>Enter a rate from another offer or a rate you want to compare against.</small>
            </div>

            <div className="field">
              <label>Repayment term (months)</label>
              <input type="number" min="1" value={term} onChange={(e) => setTerm(e.target.value)} />
            </div>

            <div className="field">
              <label>Balloon payment (%)</label>
              <input type="number" min="0" max="100" step="0.1" value={balloon} onChange={(e) => setBalloon(e.target.value)} />
            </div>

            <div className="field">
              <label>Initiation fee (R)</label>
              <input type="number" min="0" step="0.01" value={initiationFee} onChange={(e) => setInitiationFee(e.target.value)} />
            </div>

            <div className="field">
              <label>Monthly service fee (R)</label>
              <input type="number" min="0" step="0.01" value={monthlyFee} onChange={(e) => setMonthlyFee(e.target.value)} />
            </div>
          </div>

          <div className="dealer-actions">
            <button className="dealer-reset-button" onClick={reset}>
              <RotateCcw size={16} /> Reset
            </button>
            <button
              className="dealer-share-button"
              onClick={shareResult}
              disabled={!result.valid}
            >
              Share result
            </button>
          </div>
        </section>

        <section className="dealer-results">
          <div className="panel dealer-verdict">
            <div className="dealer-verdict-top">
              <div>
                <span className="eyebrow">YOUR DEAL CHECK</span>
                <h2>{result.valid ? result.status : "Check your figures"}</h2>
              </div>
              <div className={`dealer-verdict-icon ${!result.valid ? "invalid" : result.status === "High concern" ? "high" : result.status === "Review this deal" ? "review" : "good"}`}>
                {result.valid ? <ShieldCheck size={26} /> : <AlertTriangle size={26} />}
              </div>
            </div>
            <p>
              {result.valid
                ? `${result.warningCount} major warning(s) and ${result.noticeCount} item(s) to review.`
                : "Enter valid figures. The deposit must be lower than the vehicle price, and the instalment and term must be greater than zero."}
            </p>
          </div>

          {result.valid && (
            <>
              <div className="dealer-stat-grid">
                <div className="panel dealer-stat">
                  <span>Amount financed</span>
                  <strong>{money(result.financedAmount)}</strong>
                </div>
                <div className="panel dealer-stat">
                  <span>Estimated balloon</span>
                  <strong>{money(result.balloonAmount)}</strong>
                </div>
                <div className="panel dealer-stat">
                  <span>Total instalments</span>
                  <strong>{money(result.totalInstalments)}</strong>
                </div>
                <div className="panel dealer-stat">
                  <span>Estimated total paid</span>
                  <strong className="dealer-total">{money(result.totalPaid)}</strong>
                </div>
              </div>

              <div className="panel dealer-findings">
                <div className="panel-heading">
                  <div className="panel-icon green-icon">
                    <TrendingUp size={19} />
                  </div>
                  <div>
                    <h2>What we found</h2>
                    <p>Review each item before accepting the offer.</p>
                  </div>
                </div>

                <div className="dealer-finding-list">
                  {result.findings.map((finding, index) => (
                    <div className={`dealer-finding ${finding.level}`} key={index}>
                      <div className="dealer-finding-icon">
                        {finding.level === "good" ? (
                          <CheckCircle2 size={19} />
                        ) : (
                          <AlertTriangle size={19} />
                        )}
                      </div>
                      <div>
                        <h3>{finding.title}</h3>
                        <p>{finding.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <div className="disclaimer">
        <Info size={16} />
        <p>
          This tool identifies possible warning signs using the figures
          you enter. It does not prove misconduct, calculate a lender's
          official settlement amount, or replace the finance agreement.
          Confirm all fees, interest calculations and payment terms with
          the lender before signing.
        </p>
      </div>
    </div>
  );
}
