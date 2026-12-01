
import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  ScanSearch,
  LoaderCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Image as ImageIcon,
  FileCheck2,
  Calculator,
  Info,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker } from "tesseract.js";
import "./PeekScanner.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const emptyFigures = {
  vehiclePrice: "",
  deposit: "",
  monthlyInstalment: "",
  interestRate: "",
  termMonths: "",
  balloon: "",
  initiationFee: "",
  monthlyServiceFee: "",
};

const fields = [
  { key: "vehiclePrice", label: "Vehicle price", prefix: "R", hint: "Selling or cash price" },
  { key: "deposit", label: "Deposit", prefix: "R", hint: "Amount paid upfront" },
  { key: "monthlyInstalment", label: "Monthly instalment", prefix: "R", hint: "Quoted monthly repayment" },
  { key: "interestRate", label: "Interest rate", suffix: "%", hint: "Annual interest rate" },
  { key: "termMonths", label: "Finance term", suffix: "months", hint: "Total repayment period" },
  { key: "balloon", label: "Balloon / residual", prefix: "R", hint: "Final lump-sum payment" },
  { key: "initiationFee", label: "Initiation fee", prefix: "R", hint: "Once-off finance fee" },
  { key: "monthlyServiceFee", label: "Monthly service fee", prefix: "R", hint: "Monthly account fee" },
];

function parseNumber(value) {
  if (value === null || value === undefined || value === "") return 0;

  let cleaned = String(value).replace(/[Rr\s]/g, "").replace(/[^\d,.-]/g, "");

  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    const parts = cleaned.split(",");
    cleaned =
      parts[parts.length - 1].length === 2
        ? parts.slice(0, -1).join("") + "." + parts[parts.length - 1]
        : parts.join("");
  }

  return Number(cleaned) || 0;
}

function money(value) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function findAmount(text, labels) {
  for (const label of labels) {
    const expression = new RegExp(
      `(?:${label})\\s*(?:is|of|:|-)?\\s*(?:R\\s*)?([\\d,]+(?:\\.\\d{1,2})?)`,
      "i"
    );
    const match = text.match(expression);
    if (match) return String(parseNumber(match[1]));
  }
  return "";
}

function extractFigures(rawText) {
  const text = rawText
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+/g, " ");

  const result = { ...emptyFigures };

  result.vehiclePrice = findAmount(text, [
    "vehicle price",
    "selling price",
    "cash price",
    "purchase price",
    "retail price",
    "price of vehicle",
  ]);

  result.deposit = findAmount(text, [
    "deposit",
    "cash deposit",
    "customer deposit",
  ]);

  result.monthlyInstalment = findAmount(text, [
    "monthly instalment",
    "monthly installment",
    "monthly repayment",
    "monthly payment",
    "instalment amount",
    "installment amount",
  ]);

  result.balloon = findAmount(text, [
    "balloon payment",
    "balloon amount",
    "residual value",
    "residual payment",
    "final payment",
  ]);

  result.initiationFee = findAmount(text, [
    "initiation fee",
    "finance initiation fee",
    "once off fee",
    "once-off fee",
  ]);

  result.monthlyServiceFee = findAmount(text, [
    "monthly service fee",
    "service fee per month",
    "monthly account fee",
  ]);

  const rateMatch = text.match(
    /(?:interest rate|annual interest|nominal rate|finance rate|rate of interest)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)\s*%?/i
  );

  if (rateMatch) {
    result.interestRate = String(parseNumber(rateMatch[1]));
  }

  const monthMatch = text.match(
    /(?:term|period|repayment period|finance period|loan period)[^\d]{0,20}(\d{1,3})\s*(months?|mths?)/i
  );

  const yearMatch = text.match(
    /(?:term|period|repayment period|finance period|loan period)[^\d]{0,20}(\d{1,2})\s*(years?|yrs?)/i
  );

  if (monthMatch) {
    result.termMonths = monthMatch[1];
  } else if (yearMatch) {
    result.termMonths = String(Number(yearMatch[1]) * 12);
  }

  return result;
}

async function readPdf(file, onProgress) {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;

  let combinedText = "";
  const pagesToRead = Math.min(pdf.numPages, 3);

  for (let pageNumber = 1; pageNumber <= pagesToRead; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    combinedText +=
      content.items.map((item) => item.str).join(" ") + "\n";

    onProgress?.(
      Math.round((pageNumber / pagesToRead) * 35),
      `Reading PDF page ${pageNumber} of ${pagesToRead}`
    );
  }

  // If the PDF contains selectable text, use it.
  if (combinedText.replace(/\s/g, "").length > 40) {
    return combinedText;
  }

  // Otherwise, treat it as a scanned PDF and use OCR.
  const worker = await createWorker("eng");

  try {
    let ocrText = "";

    for (let pageNumber = 1; pageNumber <= pagesToRead; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      const result = await worker.recognize(canvas);
      ocrText += result.data.text + "\n";

      onProgress?.(
        35 + Math.round((pageNumber / pagesToRead) * 55),
        `Scanning PDF page ${pageNumber} of ${pagesToRead}`
      );

      canvas.width = 0;
      canvas.height = 0;
    }

    return ocrText;
  } finally {
    await worker.terminate();
  }
}

async function readImage(file, onProgress) {
  const worker = await createWorker("eng");

  try {
    onProgress?.(10, "Preparing image...");
    const result = await worker.recognize(file);
    onProgress?.(95, "Reading extracted text...");
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}

function calculateEstimatedPayment(principal, annualRate, months, balloon) {
  if (!principal || !months) return 0;

  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) {
    return (principal - balloon) / months;
  }

  const discountedBalloon =
    balloon / Math.pow(1 + monthlyRate, months);

  const numerator =
    (principal - discountedBalloon) * monthlyRate;

  const denominator =
    1 - Math.pow(1 + monthlyRate, -months);

  return denominator ? numerator / denominator : 0;
}

export default function PeekScanner() {
  const fileInput = useRef(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [figures, setFigures] = useState(emptyFigures);
  const [rawText, setRawText] = useState("");
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [error, setError] = useState("");
  const [showText, setShowText] = useState(false);
  const [analysed, setAnalysed] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const updateFigure = (key, value) => {
    setFigures((current) => ({ ...current, [key]: value }));
    setAnalysed(false);
  };

  const resetScanner = () => {
    setFile(null);
    setFigures(emptyFigures);
    setRawText("");
    setStatus("idle");
    setProgress(0);
    setProgressMessage("");
    setError("");
    setAnalysed(false);
    setShowText(false);

    if (fileInput.current) fileInput.current.value = "";
  };

  const processFile = async (selectedFile) => {
    if (!selectedFile) return;

    const isPdf = selectedFile.type === "application/pdf";
    const isImage = selectedFile.type.startsWith("image/");

    if (!isPdf && !isImage) {
      setError("Please upload a PDF, JPG or PNG file.");
      return;
    }

    if (selectedFile.size > 15 * 1024 * 1024) {
      setError("This file is larger than 15 MB. Please choose a smaller file.");
      return;
    }

    setFile(selectedFile);
    setError("");
    setFigures(emptyFigures);
    setRawText("");
    setAnalysed(false);
    setStatus("processing");
    setProgress(0);

    try {
      const extractedText = isPdf
        ? await readPdf(selectedFile, (value, message) => {
            setProgress(value);
            setProgressMessage(message);
          })
        : await readImage(selectedFile, (value, message) => {
            setProgress(value);
            setProgressMessage(message);
          });

      setRawText(extractedText);

      const extractedFigures = extractFigures(extractedText);
      setFigures(extractedFigures);
      setProgress(100);
      setProgressMessage("Document scan complete.");
      setStatus("complete");
    } catch (scanError) {
      console.error(scanError);
      setError(
        "We couldn't read this document. Try a clearer image or another PDF."
      );
      setStatus("error");
    }
  };

  const vehiclePrice = parseNumber(figures.vehiclePrice);
  const deposit = parseNumber(figures.deposit);
  const instalment = parseNumber(figures.monthlyInstalment);
  const rate = parseNumber(figures.interestRate);
  const months = parseNumber(figures.termMonths);
  const balloon = parseNumber(figures.balloon);
  const initiationFee = parseNumber(figures.initiationFee);
  const serviceFee = parseNumber(figures.monthlyServiceFee);

  const financedAmount = Math.max(vehiclePrice - deposit, 0);

  const estimatedInstalment = calculateEstimatedPayment(
    financedAmount,
    rate,
    months,
    balloon
  );

  const quotedTotal =
    instalment * months +
    deposit +
    balloon +
    initiationFee +
    serviceFee * months;

  const requiredFieldsPresent =
    vehiclePrice > 0 &&
    figures.deposit !== "" &&
    instalment > 0 &&
    rate > 0 &&
    months > 0;

  const difference =
    estimatedInstalment > 0 && instalment > 0
      ? ((instalment - estimatedInstalment) / estimatedInstalment) * 100
      : 0;

  const missingFields = [
    ["Vehicle price", vehiclePrice],
    ["Deposit", figures.deposit !== "" ? 1 : 0],
    ["Monthly instalment", instalment],
    ["Interest rate", rate],
    ["Finance term", months],
  ].filter(([, value]) => !value);

  const warnings = [];

  if (missingFields.length) {
    warnings.push({
      type: "warning",
      title: "Some important figures are missing",
      description: `Check the following details: ${missingFields
        .map(([name]) => name)
        .join(", ")}.`,
    });
  }

  if (balloon > 0 && vehiclePrice > 0 && balloon / vehiclePrice > 0.3) {
    warnings.push({
      type: "warning",
      title: "Large balloon payment",
      description:
        "The balloon is more than 30% of the vehicle price. Make sure you understand the final payment and how you plan to settle it.",
    });
  }

  if (
    requiredFieldsPresent &&
    estimatedInstalment > 0 &&
    Math.abs(difference) > 5
  ) {
    warnings.push({
      type: "warning",
      title: "Instalment needs a closer look",
      description:
        "The quoted instalment differs from our simplified estimate by more than 5%. Fees, payment timing, rate structure or other terms may explain the difference. Check the quotation with the dealer.",
    });
  }

  if (!warnings.length) {
    warnings.push({
      type: "success",
      title: "No automatic warning detected",
      description:
        "The key figures have been captured. This does not mean the finance offer is approved or guaranteed to be fair.",
    });
  }

  const handleAnalyse = () => {
    setAnalysed(true);
  };

  return (
    <div className="peek-scanner">
      <div className="scanner-heading">
        <div>
          <div className="scanner-eyebrow">
            <ScanSearch size={15} /> REPAyPEEK INTELLIGENCE
          </div>
          <h1>Peek Scanner</h1>
          <p>
            Upload a dealer quotation. We'll help you uncover what the numbers
            actually mean.
          </p>
        </div>

        <div className="scanner-heading-icon">
          <ScanSearch size={29} />
        </div>
      </div>

      <div className="scanner-upload-layout">
        <section className="scanner-panel upload-panel">
          <div className="scanner-section-title">
            <div>
              <span className="scanner-step">01</span>
              <h2>Upload your quotation</h2>
            </div>
            {file && (
              <button className="scanner-reset" onClick={resetScanner}>
                <RefreshCw size={14} /> Reset
              </button>
            )}
          </div>

          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            hidden
            onChange={(event) => processFile(event.target.files?.[0])}
          />

          {!file ? (
            <button
              className="scanner-dropzone"
              onClick={() => fileInput.current?.click()}
            >
              <span className="scanner-upload-icon">
                <Upload size={27} />
              </span>
              <strong>Drop your quotation here</strong>
              <span>or click to browse your files</span>
              <small>PDF, JPG or PNG · Maximum 15 MB</small>
            </button>
          ) : (
            <div className="scanner-file-card">
              <div className="scanner-file-icon">
                {file.type === "application/pdf" ? (
                  <FileText size={27} />
                ) : (
                  <ImageIcon size={27} />
                )}
              </div>
              <div className="scanner-file-info">
                <strong>{file.name}</strong>
                <span>{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
              {status === "complete" && (
                <CheckCircle2 className="scanner-success-icon" size={22} />
              )}
            </div>
          )}

          {previewUrl && (
            <div className="scanner-preview">
              <div className="scanner-preview-heading">
                <span>DOCUMENT PREVIEW</span>
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  Open file
                </a>
              </div>

              {file.type.startsWith("image/") ? (
                <img src={previewUrl} alt="Uploaded quotation preview" />
              ) : (
                <iframe
                  src={previewUrl}
                  title="Uploaded PDF quotation"
                />
              )}
            </div>
          )}

          {status === "processing" && (
            <div className="scanner-progress">
              <div className="scanner-progress-top">
                <span>
                  <LoaderCircle size={15} className="scanner-spin" />
                  {progressMessage || "Processing document..."}
                </span>
                <strong>{progress}%</strong>
              </div>
              <div className="scanner-progress-track">
                <div style={{ width: `${progress}%` }} />
              </div>
              <small>
                This may take a little while, especially for scanned PDFs.
              </small>
            </div>
          )}

          {error && (
            <div className="scanner-error">
              <AlertTriangle size={17} />
              {error}
            </div>
          )}

          {status === "complete" && (
            <div className="scanner-complete">
              <CheckCircle2 size={18} />
              <div>
                <strong>Scan completed</strong>
                <span>
                  Review the extracted figures on the right. Correct anything
                  that doesn't look right.
                </span>
              </div>
            </div>
          )}

          <div className="scanner-privacy-note">
            <Info size={16} />
            <span>
              Your document is processed in your browser in this version. It is
              not uploaded to a RepayPeek server.
            </span>
          </div>
        </section>

        <section className="scanner-panel figures-panel">
          <div className="scanner-section-title">
            <div>
              <span className="scanner-step">02</span>
              <h2>Extracted finance details</h2>
            </div>
            {status === "complete" && (
              <span className="scanner-detected">
                <CheckCircle2 size={13} /> SCANNED
              </span>
            )}
          </div>

          <p className="scanner-helper">
            These figures are editable. Check them against your quotation.
          </p>

          <div className="scanner-fields">
            {fields.map((field) => (
              <label className="scanner-field" key={field.key}>
                <span>{field.label}</span>
                <div className="scanner-input-wrap">
                  {field.prefix && (
                    <span className="scanner-input-prefix">
                      {field.prefix}
                    </span>
                  )}
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Not detected"
                    value={figures[field.key]}
                    onChange={(event) =>
                      updateFigure(field.key, event.target.value)
                    }
                  />
                  {field.suffix && (
                    <span className="scanner-input-suffix">
                      {field.suffix}
                    </span>
                  )}
                </div>
                <small>{field.hint}</small>
              </label>
            ))}
          </div>

          <button
            className="scanner-analyse-button"
            onClick={handleAnalyse}
            disabled={status !== "complete"}
          >
            <ScanSearch size={18} />
            Analyse this deal
          </button>

          {status !== "complete" && (
            <p className="scanner-disabled-note">
              Upload and scan a quotation to unlock the analysis.
            </p>
          )}
        </section>
      </div>

      {analysed && (
        <section className="scanner-results">
          <div className="scanner-results-heading">
            <div>
              <span className="scanner-step">03</span>
              <h2>Your finance X-ray</h2>
              <p>Here's what the figures in your quotation tell us.</p>
            </div>
            <span className="scanner-result-label">
              <FileCheck2 size={15} /> ANALYSIS READY
            </span>
          </div>

          <div className="scanner-metrics">
            <div className="scanner-metric">
              <span>Estimated amount financed</span>
              <strong>{money(financedAmount)}</strong>
            </div>
            <div className="scanner-metric">
              <span>Quoted monthly instalment</span>
              <strong>{money(instalment)}</strong>
            </div>
            <div className="scanner-metric scanner-metric-highlight">
              <span>Estimated total payable</span>
              <strong>{money(quotedTotal)}</strong>
              <small>Includes deposit, instalments, balloon and entered fees</small>
            </div>
            <div className="scanner-metric">
              <span>Balloon / residual</span>
              <strong>{money(balloon)}</strong>
            </div>
          </div>

          <div className="scanner-analysis-grid">
            <div className="scanner-analysis-card">
              <h3>
                <Calculator size={17} /> Instalment comparison
              </h3>
              {requiredFieldsPresent ? (
                <>
                  <div className="scanner-comparison-row">
                    <span>Dealer's quoted instalment</span>
                    <strong>{money(instalment)}</strong>
                  </div>
                  <div className="scanner-comparison-row">
                    <span>Our simplified estimate</span>
                    <strong>{money(estimatedInstalment)}</strong>
                  </div>
                  <div className="scanner-comparison-difference">
                    Difference: {difference > 0 ? "+" : ""}
                    {difference.toFixed(1)}%
                  </div>
                  <p>
                    This estimate uses the entered interest rate, term and
                    balloon. It excludes financed fees and other lender-specific
                    calculation rules.
                  </p>
                </>
              ) : (
                <p>
                  Add the vehicle price, deposit, instalment, interest rate and
                  term to compare the quoted instalment.
                </p>
              )}
            </div>

            <div className="scanner-analysis-card">
              <h3>
                <ScanSearch size={17} /> Things to check
              </h3>
              <div className="scanner-warning-list">
                {warnings.map((warning, index) => (
                  <div className="scanner-warning-item" key={index}>
                    {warning.type === "success" ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <AlertTriangle size={19} />
                    )}
                    <div>
                      <strong>{warning.title}</strong>
                      <p>{warning.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="scanner-disclaimer">
            <Info size={17} />
            <p>
              RepayPeek provides estimates and general explanations, not credit
              approval, legal advice or financial advice. OCR can misread
              figures. Always verify the numbers against the original quotation
              and ask the finance provider to explain unclear charges.
            </p>
          </div>
        </section>
      )}

      {rawText && (
        <section className="scanner-raw-text">
          <button onClick={() => setShowText((current) => !current)}>
            {showText ? "Hide" : "View"} extracted document text
          </button>
          {showText && <pre>{rawText}</pre>}
        </section>
      )}
    </div>
  );
}
