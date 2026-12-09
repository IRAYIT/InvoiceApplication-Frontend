import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import EstimateService from "../../services/EstimateService";
import ClientService from "../../services/ClientService";
import "./EstimateDetail.css";

/* Small inline icon set */
const IconPrinter = (props) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const IconDuplicate = (props) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const IconUser = (props) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconClock = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </svg>
);

const formatCurrency = (n, currency, locale) =>
  `${Number(n || 0).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency || ""}`;

const formatHistoryDate = (iso, locale) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// "Your reference"/"Our reference" were folded into the single `notes`
// field on save (see EstimateForm's buildPayload) — this pulls them
// back out for display here, since the backend has no dedicated
// fields for them.
const parseReferencesFromNotes = (notes) => {
  const result = { yourReference: "", ourReference: "" };
  if (!notes) return result;
  notes.split("\n").forEach((line) => {
    const yourMatch = line.match(/^Your reference:\s*(.*)$/i);
    const ourMatch = line.match(/^Our reference:\s*(.*)$/i);
    if (yourMatch) result.yourReference = yourMatch[1];
    if (ourMatch) result.ourReference = ourMatch[1];
  });
  return result;
};

const getClientAddressLines = (client) => {
  if (!client?.address) return [];
  const { careOf, streetAddress, zipCode, city, country } = client.address;
  return [careOf, streetAddress, [zipCode, city].filter(Boolean).join(" "), country].filter(Boolean);
};

/**
 * EstimateDetail
 *
 * Document-style preview of a single estimate with a right-hand action
 * panel and status history — opened by clicking an estimate number or
 * client name in ManageEstimates.
 *
 * Props:
 * - estimateId  required
 * - onNavigate  (route, id) => void
 */
export default function EstimateDetail({ estimateId, onNavigate }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("sv") ? "sv-SE" : "en-GB";
  const [estimate, setEstimate] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  // Duplicate is now a two-step flow: clicking "Duplicate" only opens a
  // confirmation dialog; nothing is created until the user confirms, and
  // even then it just hands off to EstimateForm in duplicate-prefill mode
  // (see App.jsx's "duplicateEstimate" route) rather than POSTing here.
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  useEffect(() => {
    if (!estimateId) return;
    let cancelled = false;

    setLoading(true);
    setError(null);

    EstimateService.getEstimateById(estimateId)
      .then(({ data }) => {
        if (cancelled) return;
        setEstimate(data);
        // The estimate itself only carries clientId/clientName — the
        // address block on the right needs the full client record.
        if (data.clientId) {
          return ClientService.getClientById(data.clientId).then((c) => {
            if (!cancelled) setClient(c);
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.message || i18n.t("estimates.errors.loadOneFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [estimateId, i18n]);

  // No print/PDF endpoint on the backend — falls back to the browser's
  // print dialog, same approach used on the estimates list page.
  const handleViewAsPdf = () => window.print();

  const handleSendEstimate = async () => {
    if (!estimate?.id || sending) return;

    setSending(true);
    try {
      const { data } = await EstimateService.sendEstimate(estimate.id);
      setEstimate((current) => ({ ...(current || {}), ...(data || {}), status: data?.status || "SENT" }));
      alert(t("estimates.success.sent", { estimateNumber: estimate.estimateNumber || estimate.id }));
    } catch (err) {
      console.error("Error sending estimate:", err);
      alert(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        t("estimates.errors.sendFailed")
      );
    } finally {
      setSending(false);
    }
  };

  const handleDuplicateClick = () => setShowDuplicateConfirm(true);
  const handleCancelDuplicate = () => setShowDuplicateConfirm(false);

  // Confirming just navigates to the create form pre-loaded with this
  // estimate's content — the actual POST only happens if/when the user
  // clicks "Create estimate" on that page.
  const handleConfirmDuplicate = () => {
    setShowDuplicateConfirm(false);
    onNavigate && onNavigate("duplicateEstimate", estimate.id);
  };

  // No dedicated "convert to invoice" endpoint — this is a practical
  // shortcut (opens a new invoice pre-filled with the same client)
  // rather than a true one-click conversion, since EstimateResponseDTO's
  // `convertedInvoiceId` field implies the concept exists but no route
  // to trigger it is exposed here.
  const handleCreateInvoice = () => {
    if (!estimate) return;
    onNavigate &&
      onNavigate("newInvoice", null, {
        client: { id: estimate.clientId, name: estimate.clientName },
      });
  };

  if (loading) {
    return (
      <main className="ed-content">
        <div className="ed-loading-state">{t("estimates.form.loading")}</div>
      </main>
    );
  }

  if (error || !estimate) {
    return (
      <main className="ed-content">
        <div className="ed-error-state">{error || t("estimates.errors.notFound")}</div>
        <button className="ed-back-btn" onClick={() => onNavigate && onNavigate("estimates")}>
          {t("estimates.backToEstimates")}
        </button>
      </main>
    );
  }

  const { yourReference, ourReference } = parseReferencesFromNotes(estimate.notes);
  const addressLines = getClientAddressLines(client);
  const isSent = Boolean(estimate.sentAt);
  const isCompleted = estimate.status === "APPROVED" || estimate.status === "CONVERTED";

  const historyEntries = [
    estimate.approvedAt && { labelKey: "history.approved", date: estimate.approvedAt },
    estimate.rejectedAt && { labelKey: "history.rejected", date: estimate.rejectedAt },
    estimate.sentAt && { labelKey: "history.sent", date: estimate.sentAt },
    estimate.createdAt && { labelKey: "history.created", date: estimate.createdAt },
  ]
    .filter(Boolean)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <main className="ed-content">
      <div className="ed-layout">
        {/* Document preview */}
        <div className="ed-document">
          <div className="ed-document-heading">{t("estimates.detail.documentTitle")}</div>

          <div className="ed-info-grid">
            <div className="ed-info-col">
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.form.estimateNumber")}</span>
                <span>{estimate.estimateNumber}</span>
              </div>
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.detail.clientNumber")}</span>
                <span>{estimate.clientId}</span>
              </div>
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.form.estimateDate")}</span>
                <span>{estimate.issueDate}</span>
              </div>
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.form.validTo")}</span>
                <span className="ed-info-strong">{estimate.validUntil}</span>
              </div>
            </div>

            <div className="ed-info-col">
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.form.yourReference")}</span>
                <span>{yourReference || "—"}</span>
              </div>
              <div className="ed-info-row">
                <span className="ed-info-label">{t("estimates.form.ourReference")}</span>
                <span>{ourReference || "—"}</span>
              </div>
            </div>

            <div className="ed-address-card">
              <div className="ed-address-header">{t("estimates.detail.address")}</div>
              <div className="ed-address-body">
                <div className="ed-address-name">{estimate.clientName}</div>
                {addressLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </div>
          </div>

          <table className="ed-items-table">
            <thead>
              <tr>
                <th>{t("estimates.form.table.productService")}</th>
                <th>{t("estimates.form.table.quantity")}</th>
                <th>{t("estimates.detail.unitPrice")}</th>
                <th className="ed-col-right">{t("estimates.detail.amount")}</th>
              </tr>
            </thead>
            <tbody>
              {(estimate.items || []).map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>
                    {item.quantity}
                    {item.unit ? ` ${item.unit}` : ""}
                  </td>
                  <td>{formatCurrency(item.unitPrice, estimate.currency, locale)}</td>
                  <td className="ed-col-right">
                    {formatCurrency(item.lineTotal, estimate.currency, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ed-totals">
            <div>
              <span>{t("estimates.form.net")}</span>
              <strong>{formatCurrency(estimate.subtotal, estimate.currency, locale)}</strong>
            </div>
            <div>
              <span>{t("estimates.form.vat")}</span>
              <strong>{formatCurrency(estimate.vatAmount, estimate.currency, locale)}</strong>
            </div>
            <div className="ed-total-final">
              <span>{t("estimates.detail.totalToPay")}</span>
              <strong>{formatCurrency(estimate.total, estimate.currency, locale)}</strong>
            </div>
          </div>
        </div>

        {/* Action panel */}
        <div className="ed-actions-panel">
          <button type="button" className="ed-send-link" onClick={handleSendEstimate} disabled={sending}>
            {sending ? t("estimates.detail.sending") : t("estimates.detail.sendEstimate")}
          </button>

          <button type="button" className="ed-create-invoice-btn" onClick={handleCreateInvoice}>
            {t("estimates.detail.createInvoice")}
          </button>

          {/*
          <button type="button" className="ed-create-order-btn" disabled title={t("estimates.detail.ordersUnavailable")}>
            {t("estimates.detail.createOrder")}
          </button>
          */}

          <button
            type="button"
            className="ed-edit-estimate-btn"
            onClick={() => onNavigate && onNavigate("editEstimate", estimateId)}
          >
            {t("estimates.form.editEstimate")}
          </button>

          <div className="ed-action-links">
            <button type="button" className="ed-action-link" onClick={handleViewAsPdf}>
              <IconPrinter /> {t("estimates.rowActions.viewPdf")}
            </button>
            <button type="button" className="ed-action-link" onClick={handleDuplicateClick}>
              <IconDuplicate /> {t("estimates.detail.duplicate")}
            </button>
            <button
              type="button"
              className="ed-action-link"
              onClick={() => onNavigate && onNavigate("clientDetail", estimate.clientId)}
            >
              <IconUser /> {t("estimates.rowActions.goToClient")}
            </button>
          </div>

          {/* Read-only — there's no backend endpoint yet to toggle these
              from here, so they reflect real data (sentAt / status) but
              can't be changed by clicking them. */}
          <div className="ed-flags-row">
            <label className="ed-flag" title={t("estimates.detail.readOnlyStatus")}>
              <input type="checkbox" checked={isSent} readOnly />
              {t("estimates.detail.sent")}
            </label>
            <label className="ed-flag" title={t("estimates.detail.readOnlyStatus")}>
              <input type="checkbox" checked={isCompleted} readOnly />
              {t("estimates.status.completed")}
            </label>
          </div>

          <div className="ed-history">
            <div className="ed-history-heading">
              <IconClock /> {t("estimates.detail.history")}
            </div>
            {historyEntries.map((entry, i) => (
              <div className="ed-history-entry" key={i}>
                <div className="ed-history-label">{t(`estimates.${entry.labelKey}`)}</div>
                <div className="ed-history-date">{formatHistoryDate(entry.date, locale)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Duplicate confirmation modal */}
      {showDuplicateConfirm && (
        <div className="ed-modal-overlay" onClick={handleCancelDuplicate}>
          <div className="ed-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="ed-modal-body">
              {t("estimates.detail.duplicateConfirmation")}
            </div>
            <div className="ed-modal-actions">
              <button type="button" className="ed-modal-cancel" onClick={handleCancelDuplicate}>
                {t("common.cancel")}
              </button>
              <button type="button" className="ed-modal-confirm" onClick={handleConfirmDuplicate}>
                {t("common.yesContinue")}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}