import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import EstimateService from "../../services/EstimateService";
import "./ManageEstimates.css";

/* ── Small inline icons (no external icon package required) ─────────── */
const IconGear = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <circle cx="12" cy="12" r="3" />
    <path
      d="M19.4 13.6a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.56V19.5a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.04-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.04H4.5a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.04 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H10.6a1.7 1.7 0 0 0 1.04-1.56V4.5a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.04 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V10.6a1.7 1.7 0 0 0 1.56 1.04h.09a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.04z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconChevronDown = (props) => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" {...props}>
    <path d="M5 8.5l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconEstimateDoc = (props) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M8 8h8M8 12h8M8 16h5" strokeLinecap="round" />
  </svg>
);

const IconUser = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconPrinter = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const IconMail = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m2 7 10 6 10-6" />
  </svg>
);

const IconTrash = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ── Status presentation — order controls which sections render first.
   Matches EstimateResponseDTO.status: "DRAFT / SENT / APPROVED /
   REJECTED / CONVERTED". SENT is shown as "Unanswered" (group) /
   "Waiting answer" (row), matching the reference. ──────────────────── */
   const STATUS_META = {
    SENT: {
         groupLabelKey: "unanswered",
         rowLabelKey: "waitingAnswer",
      className: "status-unanswered",
    },
  
    APPROVED: {
         groupLabelKey: "approved",
         rowLabelKey: "accepted",
      className: "status-approved",
    },
  
    REJECTED: {
         groupLabelKey: "rejected",
         rowLabelKey: "rejected",
      className: "status-rejected",
    },
  
    COMPLETED: {
         groupLabelKey: "completed",
         rowLabelKey: "completed",
      className: "status-completed",
    },
  
    DRAFT: {
         groupLabelKey: "draft",
         rowLabelKey: "draft",
      className: "status-draft",
    },
  };
  const STATUS_ORDER = [
    "SENT",
    "APPROVED",
    "REJECTED",
    "COMPLETED",
    "DRAFT",
  ];

const STATUS_OPTIONS = [
  {
    value: "APPROVED",
    labelKey: "accepted",
    className: "status-accepted",
  },
  {
    value: "REJECTED",
    labelKey: "rejected",
    className: "status-rejected",
  },
  {
    value: "COMPLETED",
    labelKey: "completed",
    className: "status-completed",
  },
];

const formatCurrency = (n, currency) => {
  const symbols = {
    INR: "₹",
    SEK: "kr",
    USD: "$",
    EUR: "€",
    GBP: "£",
  };

  const amount = Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (currency === "SEK") {
    return `${amount} kr`;
  }

  return `${symbols[currency] || currency || ""}${amount}`;
};

export default function ManageEstimates({ onNavigate }) {
  const { t, i18n } = useTranslation();
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [openStatusId, setOpenStatusId] = useState(null);
  const [sendingEstimateId, setSendingEstimateId] = useState(null);
  

  const fetchEstimates = useCallback(() => {
    EstimateService.getAllEstimates()
      .then(({ data }) => {
        setEstimates(Array.isArray(data) ? data : data?.content ?? []);
      })
      .catch((err) => {
        setError(err?.response?.data?.message || i18n.t("estimates.errors.loadFailed"));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [i18n]);

  useEffect(() => {
    fetchEstimates();
  }, [fetchEstimates]);

  const rangeStart = `${year}-01-01`;
  const rangeEnd = `${year}-12-31`;

  const filteredEstimates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return estimates.filter((est) => {
      const estYear = Number(String(est.issueDate || est.validUntil).slice(0, 4));
      if (estYear !== year) return false;
      if (!term) return true;
      return (
        est.clientName?.toLowerCase().includes(term) ||
        String(est.estimateNumber).includes(term)
      );
    });
  }, [estimates, year, search]);

  const groups = useMemo(() => {
    const byStatus = {};
  
    filteredEstimates.forEach((est) => {
      const key = est.status || "DRAFT";
  
      if (!byStatus[key]) {
        byStatus[key] = [];
      }
  
      byStatus[key].push(est);
    });
  
    return STATUS_ORDER
      .filter((key) => byStatus[key]?.length)
      .map((key) => {
        const list = byStatus[key];
  
        // Separate totals by currency
        const currencyTotals = {};
  
        list.forEach((est) => {
          const currency = est.currency || "SEK";
  
          if (!currencyTotals[currency]) {
            currencyTotals[currency] = {
              total: 0,
              vat: 0,
            };
          }
  
          currencyTotals[currency].total += Number(est.total || 0);
          currencyTotals[currency].vat += Number(est.vatAmount || 0);
        });
  
        return {
          key,
          meta: STATUS_META[key] || STATUS_META.DRAFT,
          list,
          currencyTotals,
        };
      });
  }, [filteredEstimates]);

  const handleStatusChange = async (estimate, newStatus) => {
    setOpenStatusId(null);
  
    try {
      let response;
  
      if (newStatus === "APPROVED") {
        response = await EstimateService.approveEstimate(estimate.id);
      } else if (newStatus === "REJECTED") {
        response = await EstimateService.rejectEstimate(estimate.id);
      } else if (newStatus === "COMPLETED") {
        response = await EstimateService.convertToInvoice(estimate.id);
      }
  
      setEstimates((prev) =>
        prev.map((est) =>
          est.id === estimate.id
            ? {
                ...est,
                status: response?.data?.status || newStatus,
              }
            : est
        )
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          t("estimates.errors.updateStatusFailed")
      );
    }
  };

  const handleDeleteEstimate = async (id) => {
    setOpenMenuId(null);
    setDeleteError(null);
  
    try {
      await EstimateService.deleteEstimate(id);
  
      setEstimates((prev) =>
        prev.filter((est) => est.id !== id)
      );
    } catch (err) {
      console.error("Error deleting estimate:", err);
  
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        t("estimates.errors.cannotDelete");
  
      setDeleteError(message);
    }
  };

  // No print/PDF endpoint exists on the backend yet — this falls back to
  // the browser's own print dialog, which is a reasonable stand-in until
  // a real "generate PDF" endpoint is added.
  const handleViewAsPdf = () => {
    setOpenMenuId(null);
    window.print();
  };

  const handleSendToClient = async (estimate) => {
    setOpenMenuId(null);
    if (sendingEstimateId) return;

    setSendingEstimateId(estimate.id);
    setError(null);
    try {
      const { data } = await EstimateService.sendEstimate(estimate.id);
      setEstimates((prev) =>
        prev.map((item) =>
          item.id === estimate.id
            ? { ...item, ...(data || {}), status: data?.status || "SENT" }
            : item
        )
      );
      alert(t("estimates.success.sent", { estimateNumber: estimate.estimateNumber }));
    } catch (err) {
      console.error("Error sending estimate:", err);
      setError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        t("estimates.errors.sendFailed")
      );
    } finally {
      setSendingEstimateId(null);
    }
  };

  if (loading) {
    return (
      <main className="es-content">
        <div className="es-page-header">
          <h1>{t("estimates.title")}</h1>
        </div>
        <div className="es-loading-state">{t("estimates.loading")}</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="es-content">
        <div className="es-page-header">
          <h1>{t("estimates.title")}</h1>
        </div>
        <div className="es-error-state">{error}</div>
      </main>
    );
  }

  return (
    <main className="es-content">
      <div className="es-page-header">
        <h1>{t("estimates.title")}</h1>
      </div>

      <div className="es-toolbar">
        <div className="es-left-actions">
          <button
            className="es-btn es-btn-primary"
            onClick={() => onNavigate && onNavigate("newEstimate")}
          >
            <IconEstimateDoc />
            {t("estimates.newEstimate")}
          </button>
        </div>

        <div className="es-center-nav">
          <button onClick={() => setYear((y) => y - 1)} aria-label={t("estimates.previousYear")}>
            {"‹"}
          </button>
          <div className="es-year-box">{year}</div>
          <button onClick={() => setYear((y) => y + 1)} aria-label={t("estimates.nextYear")}>
            {"›"}
          </button>
        </div>

        <div className="es-right-actions">
          <input type="text" value={rangeStart} readOnly className="es-date-input" />
          <span>-</span>
          <input type="text" value={rangeEnd} readOnly className="es-date-input" />
          <input
            type="text"
            placeholder={t("estimates.searchPlaceholder")}
            className="es-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="es-estimate-area">
        {groups.length === 0 ? (
          <div className="es-empty-state">
            <p>{t("estimates.empty")}</p>
          </div>
        ) : (
          groups.map((group) => (
            <section className={`es-status-group ${group.meta.className}`} key={group.key}>
              <div className="es-status-summary">
                <div className="es-status-label">
                  {t(`estimates.status.${group.meta.groupLabelKey}`)}
                </div>

                {Object.entries(group.currencyTotals).map(([currency, values]) => (
                  <div key={currency}>
                    <div className="es-status-amount">
                      {formatCurrency(values.total, currency)}
                    </div>

                    <div className="es-status-vat">
                      {t("estimates.ofWhichVat", { amount: formatCurrency(values.vat, currency) })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="es-status-table">
                <div className="es-status-table-header">
                  <div>{t("estimates.table.number")}</div>
                  <div>{t("estimates.table.client")}</div>
                  <div>{t("estimates.table.total")}</div>
                  <div>{t("estimates.table.validTo")}</div>
                  <div>{t("estimates.table.sent")}</div>
                  <div>{t("estimates.table.status")}</div>
                  <div className="es-menu-col" />
                </div>

                {group.list.map((est) => (
                  <div className="es-status-table-row" key={est.id}>
                    <div>
                      <a
                        href="#estimate"
                        className="es-estimate-number-link"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate && onNavigate("estimateDetail", est.id);
                        }}
                      >
                        {est.estimateNumber}
                      </a>
                    </div>
                    <div>
                      {/* Opens the same estimate detail/preview page as the
                          estimate-number link above (matches the reference
                          behavior for clicking a client name in the list). */}
                      <a
                        href="#estimate"
                        className="es-client-link"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate && onNavigate("estimateDetail", est.id);
                        }}
                      >
                        {est.clientName}
                      </a>
                    </div>
                    <div>{formatCurrency(est.total, est.currency)}</div>
                    <div>{est.validUntil}</div>
                    <div>
                      <input type="checkbox" checked={!!est.sentAt} readOnly />
                    </div>
                    <div className="es-status-badge-cell">
                      <div className="es-status-dropdown-wrapper">
                        <button
                          type="button"
                          className={`es-status-dropdown-btn ${group.meta.className}`}
                          onClick={() =>
                            setOpenStatusId((prev) =>
                              prev === est.id ? null : est.id
                            )
                          }
                        >
                          <span>{t(`estimates.status.${group.meta.rowLabelKey}`)}</span>

                          <span className="es-status-arrow">
                            {openStatusId === est.id ? "▲" : "▼"}
                          </span>
                        </button>

                        {openStatusId === est.id && (
                          <div className="es-status-dropdown">
                            {STATUS_OPTIONS.map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() =>
                                  handleStatusChange(est, option.value)
                                }
                              >
                                <span
                                  className={`es-status-dot ${option.className}`}
                                />
                                <span>{t(`estimates.status.${option.labelKey}`)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="es-row-menu">
                      <button
                        type="button"
                        className="es-row-menu-btn"
                        aria-label={t("estimates.rowActions.label")}
                        onClick={() => setOpenMenuId((prev) => (prev === est.id ? null : est.id))}
                      >
                        <IconGear />
                        <IconChevronDown />
                      </button>

                      {openMenuId === est.id && (
                        <div className="es-row-menu-dropdown">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onNavigate && onNavigate("clientDetail", est.clientId);
                            }}
                          >
                            <IconUser /> {t("estimates.rowActions.goToClient")}
                          </button>
                          <button type="button" onClick={handleViewAsPdf}>
                            <IconPrinter /> {t("estimates.rowActions.viewPdf")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendToClient(est)}
                            disabled={sendingEstimateId === est.id}
                          >
                            <IconMail /> {sendingEstimateId === est.id
                              ? t("estimates.detail.sending")
                              : t("estimates.rowActions.send")}
                          </button>
                          <button
                            type="button"
                            className="es-row-menu-danger"
                            onClick={() => handleDeleteEstimate(est.id)}
                          >
                            <IconTrash /> {t("common.delete")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      <footer className="es-footer">
        <span>♡ {t("estimates.footer.faq")}</span>
        <span>❓ {t("estimates.footer.help")}</span>
        <span>✉ {t("estimates.footer.emailUs")}</span>
        <span>☎ {t("estimates.footer.callUs")}</span>
        <span>🕒 {t("estimates.footer.hours")}</span>
      </footer>

      <button className="es-help-btn">❓ {t("estimates.footer.help")}</button>

      {/* Delete error popup */}
      {deleteError && (
        <div className="es-error-modal-overlay">
          <div className="es-error-modal">

            <button
              type="button"
              className="es-error-modal-close"
              onClick={() => setDeleteError(null)}
            >
              ×
            </button>

            <div className="es-error-modal-icon">
              !
            </div>

            <h3>{t("estimates.errors.deleteTitle")}</h3>

            <p>{deleteError}</p>

            <button
              type="button"
              className="es-error-modal-ok"
              onClick={() => setDeleteError(null)}
            >
              {t("common.close")}
            </button>

          </div>
        </div>
      )}
    </main>
  );
}