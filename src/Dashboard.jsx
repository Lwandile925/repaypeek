import React from "react";
import {
  CarFront,
  House,
  Wallet,
  Scale,
  ScanSearch,
  ShieldCheck,
  Fuel,
  Activity,
  ArrowUpRight,
  ArrowRightLeft,
  LayoutDashboard,
  TrendingUp,
} from "lucide-react";

import "./Dashboard.css";

const tools = [
  {
    title: "Car Finance",
    description: "Calculate your monthly vehicle repayments and total finance cost.",
    icon: CarFront,
    page: "Car Finance",
  },
  {
    title: "Property Finance",
    description: "Estimate your home loan repayments and interest.",
    icon: House,
    page: "Property",
  },
  {
    title: "Affordability Checker",
    description: "Check how a proposed repayment fits your monthly budget.",
    icon: Wallet,
    page: "Affordability",
  },
  {
    title: "Cash vs Finance",
    description: "Compare buying a vehicle with cash or financing it.",
    icon: ArrowRightLeft,
    page: "Cash vs Finance",
  },
  {
    title: "Deal Battle",
    description: "Compare two finance offers side by side.",
    icon: Scale,
    page: "Deal Battle",
  },
  {
    title: "Peek Scanner",
    description: "Scan a dealer quotation and review its figures.",
    icon: ScanSearch,
    page: "Peek Scanner",
  },
  {
    title: "Dealer Trick Checker",
    description: "Identify figures and terms that deserve a closer look.",
    icon: ShieldCheck,
    page: "Dealer Trick Checker",
  },
  {
    title: "Life After the Instalment",
    description: "Estimate the other monthly costs of owning a vehicle.",
    icon: Fuel,
    page: "Life After the Instalment",
  },
  {
    title: "What If?",
    description: "Test how changing your finance details affects the deal.",
    icon: TrendingUp,
    page: "What If?",
  },
  {
    title: "Financial X-Ray",
    description: "Break down the costs behind a finance agreement.",
    icon: Activity,
    page: "Financial X-Ray",
  },
];

export default function Dashboard({ onNavigate }) {
  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">
            <LayoutDashboard size={15} />
            YOUR FINANCIAL CONTROL CENTRE
          </span>

          <h1>
            Welcome to <span>RepayPeek.</span>
          </h1>

          <p>
            Peek into the numbers before you commit. Understand your repayments,
            compare your options and make more informed financial decisions.
          </p>
        </div>

        <div className="dashboard-brand-mark">
          <TrendingUp size={42} />
        </div>
      </div>

      <div className="dashboard-section-heading">
        <div>
          <h2>Your tools</h2>
          <p>Choose a tool to start exploring your numbers.</p>
        </div>

        <span className="dashboard-tool-count">
          {tools.length} TOOLS
        </span>
      </div>

      <div className="dashboard-tools-grid">
        {tools.map((tool) => {
          const Icon = tool.icon;

          return (
            <button
              className="dashboard-tool-card"
              key={tool.page}
              onClick={() => onNavigate?.(tool.page)}
              type="button"
            >
              <div className="dashboard-tool-top">
                <div className="dashboard-tool-icon">
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  className="dashboard-card-arrow"
                  size={19}
                />
              </div>

              <h3>{tool.title}</h3>
              <p>{tool.description}</p>

              <span className="dashboard-open-link">
                Open tool <ArrowUpRight size={14} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="dashboard-bottom-note">
        <div className="dashboard-note-icon">
          <ShieldCheck size={21} />
        </div>

        <div>
          <h3>Understand before you commit.</h3>
          <p>
            RepayPeek provides estimates to help you understand financial
            decisions. Results are not credit approval or financial advice.
            Always check the figures in your official agreement.
          </p>
        </div>
      </div>
    </div>
  );
}