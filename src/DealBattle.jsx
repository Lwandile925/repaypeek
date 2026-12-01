
import { useMemo, useState } from "react";
import {
  Scale,
  Trophy,
  Wallet,
  TrendingDown,
  Info,
  RotateCcw,
} from "lucide-react";
import "./DealBattle.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const numberValue = (value) => Math.max(0, Number(value) || 0);

const defaultOffer = {
  price: 350000,
  deposit: 50000,
  rate: 11.75,
  term: 72,
  balloon: 20,
  initiation: 1207.5,
  monthlyFee: 69,
};

function calculateInstalment(principal, annualRate, months, balloon) {
  if (months <= 0) return 0;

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

function calculateOffer(offer) {
  const price = numberValue(offer.price);
  const deposit = Math.min(numberValue(offer.deposit), price);
  const financed = Math.max(0, price - deposit);
  const term = Number(offer.term);
  const rate = numberValue(offer.rate);

  const balloon =
    financed * (numberValue(offer.balloon) / 100);

  const instalment = calculateInstalment(
    financed,
    rate,
    term,
    balloon
  );

  const instalmentsTotal = instalment * term;
  const serviceFees = numberValue(offer.monthlyFee) * term;
  const fees =
    numberValue(offer.initiation) + serviceFees;

  const interest = Math.max(
    0,
    instalmentsTotal + balloon - financed
  );

  const totalCost =
    deposit + instalmentsTotal + balloon + fees;

  return {
    price,
    deposit,
    financed,
    balloon,
    instalment,
    monthlyFee: numberValue(offer.monthlyFee),
    monthlyOutflow: instalment + numberValue(offer.monthlyFee),
    instalmentsTotal,
    fees,
    interest,
    totalCost,
  };
}

function OfferCard({ title, offer, setOffer, result, winner }) {
  const update = (field, value) => {
    setOffer((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  return (
    <section className={`battle-offer ${winner ? "battle-winner" : ""}`}>
      <div className="battle-offer-heading">
        <div>
          <span className="battle-eyebrow">FINANCE OFFER</span>
          <h2>{title}</h2>
        </div>

        {winner && (
          <span className="battle-winner-label">
            <Trophy size={15} /> Lower total cost
          </span>
        )}
      </div>

      <div className="battle-fields">
        <div className="battle-field">
          <label>VEHICLE PRICE (R)</label>
          <input
            type="number"
            min="0"
            value={offer.price}
            onChange={(e) => update("price", e.target.value)}
          />
        </div>

        <div className="battle-field">
          <label>DEPOSIT (R)</label>
          <input
            type="number"
            min="0"
            value={offer.deposit}
            onChange={(e) => update("deposit", e.target.value)}
          />
        </div>

        <div className="battle-field">
          <label>INTEREST RATE (% PER YEAR)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={offer.rate}
            onChange={(e) => update("rate", e.target.value)}
          />
        </div>

        <div className="battle-field">
          <label>REPAYMENT PERIOD</label>
          <select
            value={offer.term}
            onChange={(e) => update("term", Number(e.target.value))}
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

        <div className="battle-field battle-full-field">
          <div className="battle-range-heading">
            <label>BALLOON PAYMENT</label>
            <strong>{offer.balloon}%</strong>
          </div>

          <input
            className="battle-range"
            type="range"
            min="0"
            max="40"
            step="1"
            value={offer.balloon}
            onChange={(e) => update("balloon", Number(e.target.value))}
          />

          <div className="battle-range-labels">
            <span>No balloon</span>
            <span>40% residual</span>
          </div>

          <p className="battle-hint">
            Estimated final payment: {money(result.balloon)}
          </p>
        </div>

        <div className="battle-field">
          <label>INITIATION FEE (R)</label>
          <input
            type="number"
            min="0"
            value={offer.initiation}
            onChange={(e) => update("initiation", e.target.value)}
          />
        </div>

        <div className="battle-field">
          <label>MONTHLY SERVICE FEE (R)</label>
          <input
            type="number"
            min="0"
            value={offer.monthlyFee}
            onChange={(e) => update("monthlyFee", e.target.value)}
          />
        </div>
      </div>

      <div className="battle-offer-results">
        <div>
          <span>MONTHLY INSTALMENT</span>
          <strong>{money(result.instalment)}</strong>
        </div>

        <div>
          <span>MONTHLY INCLUDING SERVICE FEE</span>
          <strong>{money(result.monthlyOutflow)}</strong>
        </div>

        <div>
          <span>AMOUNT FINANCED</span>
          <strong>{money(result.financed)}</strong>
        </div>

        <div>
          <span>TOTAL INTEREST</span>
          <strong>{money(result.interest)}</strong>
        </div>

        <div>
          <span>TOTAL FEES</span>
          <strong>{money(result.fees)}</strong>
        </div>

        <div className="battle-total">
          <span>ESTIMATED TOTAL COST</span>
          <strong>{money(result.totalCost)}</strong>
        </div>
      </div>

      {numberValue(offer.deposit) > numberValue(offer.price) && (
        <p className="battle-warning">
          Deposit is higher than the vehicle price. The financed amount
          has been set to zero.
        </p>
      )}
    </section>
  );
}

export default function DealBattle() {
  const [offerA, setOfferA] = useState({ ...defaultOffer });
  const [offerB, setOfferB] = useState({
    ...defaultOffer,
    rate: 13.5,
    deposit: 40000,
    balloon: 25,
  });

  const resultA = useMemo(
    () => calculateOffer(offerA),
    [offerA]
  );

  const resultB = useMemo(
    () => calculateOffer(offerB),
    [offerB]
  );

  const difference = Math.abs(
    resultA.totalCost - resultB.totalCost
  );

  const samePrice =
    resultA.price === resultB.price;

  const sameTerm =
    Number(offerA.term) === Number(offerB.term);

  let winner = "tie";

  if (resultA.totalCost < resultB.totalCost) {
    winner = "A";
  } else if (resultB.totalCost < resultA.totalCost) {
    winner = "B";
  }

  const resetOffers = () => {
    setOfferA({ ...defaultOffer });
    setOfferB({
      ...defaultOffer,
      rate: 13.5,
      deposit: 40000,
      balloon: 25,
    });
  };

  return (
    <div className="page-content deal-battle-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            FINANCIAL INTELLIGENCE
          </div>

          <h1>Deal <span>Battle.</span></h1>

          <p>
            Two finance offers enter. Find out which one costs you less
            over the full repayment period.
          </p>
        </div>

        <button className="battle-reset-button" onClick={resetOffers}>
          <RotateCcw size={16} /> Reset offers
        </button>
      </section>

      <section className="battle-intro">
        <div className="battle-intro-icon">
          <Scale size={25} />
        </div>

        <div>
          <h3>Compare the full deal, not just the monthly payment.</h3>
          <p>
            Enter the figures from each finance quotation. You can edit
            every field to test different offers.
          </p>
        </div>
      </section>

      <section className="battle-grid">
        <OfferCard
          title="Offer A"
          offer={offerA}
          setOffer={setOfferA}
          result={resultA}
          winner={winner === "A"}
        />

        <OfferCard
          title="Offer B"
          offer={offerB}
          setOffer={setOfferB}
          result={resultB}
          winner={winner === "B"}
        />
      </section>

      <section className="battle-verdict">
        <div className="battle-verdict-top">
          <div className="battle-verdict-icon">
            <Trophy size={23} />
          </div>

          <div>
            <span className="battle-eyebrow">THE RESULT</span>
            <h2>
              {winner === "tie"
                ? "It's a tie."
                : `Offer ${winner} costs less.`}
            </h2>
          </div>
        </div>

        <div className="battle-savings">
          <span>
            {winner === "tie"
              ? "DIFFERENCE IN TOTAL COST"
              : "POTENTIAL SAVING"}
          </span>
          <strong>{money(difference)}</strong>
          <p>
            {winner === "tie"
              ? "Both offers have the same estimated total cost."
              : `Based on the figures entered, Offer ${winner} has the lower estimated total cost.`}
          </p>
        </div>

        <div className="battle-comparison">
          <div>
            <span>Offer A total</span>
            <strong>{money(resultA.totalCost)}</strong>
          </div>

          <div>
            <span>Offer B total</span>
            <strong>{money(resultB.totalCost)}</strong>
          </div>
        </div>

        <div className="battle-extra-comparison">
          <div>
            <Wallet size={17} />
            <span>Monthly outflow difference</span>
            <strong>
              {money(
                Math.abs(resultA.monthlyOutflow - resultB.monthlyOutflow)
              )}
            </strong>
          </div>

          <div>
            <TrendingDown size={17} />
            <span>Interest difference</span>
            <strong>
              {money(Math.abs(resultA.interest - resultB.interest))}
            </strong>
          </div>
        </div>
      </section>

      {!samePrice && (
        <div className="battle-notice">
          <Info size={18} />
          <p>
            These offers have different vehicle prices. The lower total
            cost may simply reflect a cheaper vehicle. For a fair
            finance comparison, use the same vehicle price and compare
            the deposit, interest, term, balloon and fees.
          </p>
        </div>
      )}

      {!sameTerm && (
        <div className="battle-notice">
          <Info size={18} />
          <p>
            These offers have different repayment periods. A longer
            term can reduce the monthly instalment while increasing
            the overall cost.
          </p>
        </div>
      )}

      <div className="battle-disclaimer">
        <Info size={17} />
        <p>
          Estimates only. This comparison assumes a fixed annual
          interest rate, monthly repayments and fees paid separately
          rather than financed. Actual lender quotations may include
          additional charges or different calculation methods. Check
          the final settlement and repayment figures with the finance
          provider before signing.
        </p>
      </div>
    </div>
  );
}
