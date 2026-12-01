
import { useEffect, useState } from "react";
import {
  Bookmark,
  Trash2,
  RefreshCw,
  CalendarDays,
  CarFront,
  Eye,
} from "lucide-react";
import {
  getSavedCalculations,
  deleteSavedCalculation,
} from "./savedCalculations.js";
import "./SavedCalculations.css";

const money = (value) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function SavedCalculations({ onLoad }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getSavedCalculations();
      setItems(data || []);
    } catch (err) {
      setError(err.message || "Could not load saved calculations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved calculation?")) return;

    setDeleting(id);
    setError("");

    try {
      await deleteSavedCalculation(id);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || "Could not delete this calculation.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className="saved-page">
      <div className="saved-header">
        <div>
          <span className="saved-eyebrow">YOUR FINANCIAL RECORDS</span>
          <h1>Saved <span>Calculations.</span></h1>
          <p>Keep track of the deals you've analysed.</p>
        </div>

        <button
          className="saved-refresh"
          onClick={loadItems}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && <div className="saved-error">{error}</div>}

      {loading ? (
        <div className="saved-empty">
          <RefreshCw className="saved-spinner" size={26} />
          <p>Loading your calculations...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="saved-empty">
          <div className="saved-empty-icon">
            <Bookmark size={28} />
          </div>
          <h2>No saved calculations yet.</h2>
          <p>
            Open Car Finance, create a calculation and use the Save button
            to keep it here.
          </p>
        </div>
      ) : (
        <div className="saved-grid">
          {items.map((item) => (
            <article className="saved-card" key={item.id}>
              <div className="saved-card-top">
                <div className="saved-card-icon">
                  <CarFront size={21} />
                </div>
                <span className="saved-tool">{item.tool}</span>
              </div>

              <h2>{item.title}</h2>

              <div className="saved-date">
                <CalendarDays size={14} />
                {new Date(item.created_at).toLocaleDateString("en-ZA", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </div>

              <div className="saved-card-result">
                <span>ESTIMATED MONTHLY INSTALMENT</span>
                <strong>{money(item.results?.instalment)}</strong>
              </div>

              <div className="saved-card-actions">
                <button
                  className="saved-open"
                  onClick={() => onLoad?.(item)}
                >
                  <Eye size={15} />
                  View details
                </button>

                <button
                  className="saved-delete"
                  onClick={() => handleDelete(item.id)}
                  disabled={deleting === item.id}
                  aria-label="Delete calculation"
                  title="Delete calculation"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
