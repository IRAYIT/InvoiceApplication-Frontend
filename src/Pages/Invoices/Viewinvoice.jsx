import React, { useEffect, useRef, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useTranslation } from "react-i18next";
import InvoiceService from "../../services/InvoicesService";
import "./Viewinvoice.css";
import PaymentModal from "./PaymentModal";
import SendInvoicePanel from "./Sendinvoicepanel";
import ConfirmDialog from "./Confirmdialog";
import companyLogo from "../../assets/logo192.png";

/* ── Small inline icons (kept consistent with ManageInvoices icon set) ──
   NOTE: width/height are no longer hardcoded here — sizing is controlled
   via CSS (.sidebar-links svg, .go-to-client svg) so it can be matched
   to the reference design without touching these components again. */
const IconPrint = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <path d="M6 9V3h12v6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 14h12v7H6z" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconDuplicate = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <rect x="9" y="9" width="12" height="12" rx="1.5" />
    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconTrash = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <path d="M4 7h16" strokeLinecap="round" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 11v6M14 11v6" strokeLinecap="round" />
  </svg>
);

const IconClient = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <circle cx="12" cy="8" r="3.2" />
    <path d="M5 20c0-3.6 3.1-6.3 7-6.3s7 2.7 7 6.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconHistory = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const formatKr = (n) =>
  `${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

const formatHistoryTimestamp = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Maps InvoiceExtraFieldDTO.key back to the readable label shown in
// InvoiceForm's "More options" dropdown, so ViewInvoice doesn't just
// display the raw camelCase key.
const EXTRA_FIELD_LABEL_KEYS = {
  extraFieldsLong: "viewInvoice.extraFieldLabels.extraFieldsLong",
  buyerPersonalId: "viewInvoice.extraFieldLabels.buyerPersonalId",
  buyerVat: "viewInvoice.extraFieldLabels.buyerVat",
  reverseCharge: "viewInvoice.extraFieldLabels.reverseCharge",
  threePartyTrade: "viewInvoice.extraFieldLabels.threePartyTrade",
  brfOrgNo: "viewInvoice.extraFieldLabels.brfOrgNo",
  apartmentDesignation: "viewInvoice.extraFieldLabels.apartmentDesignation",
  propertyDesignation: "viewInvoice.extraFieldLabels.propertyDesignation",
};

// Brand name shown in the "sent via" footer box — matches the reference
// design's "Denna faktura skickades via Fakturan.nu." branding line.
const BRAND_NAME = "Invoice Application";

export default function ViewInvoice({ invoiceId, invoice: invoiceProp, onNavigate, autoPrint }) {
  const { t } = useTranslation();
  const [invoice, setInvoice] = useState(invoiceProp || null);
  const [loading, setLoading] = useState(!invoiceProp);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [sendPanelOpen, setSendPanelOpen] = useState(false);
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const invoiceDocRef = useRef(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState(null);
  const [sendSuccessMessage, setSendSuccessMessage] = useState("");

  const id = invoiceProp?.id ?? invoiceId;

  useEffect(() => {
    if (invoiceProp) return;
    if (!id) {
      setError(t("invoiceForm.noInvoiceSpecified"));
      setLoading(false);
      return;
    }
    let cancelled = false;

    setLoading(true);
    setError(null);

    InvoiceService.getInvoiceById(id)
      .then(({ data }) => {
        if (cancelled) return;
        setInvoice(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.message || t("viewInvoice.loadFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, invoiceProp]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const fetchPaymentHistory = async () => {
      setPaymentHistoryLoading(true);
      setPaymentHistoryError(null);

      try {
        const { data } = await InvoiceService.getPayments(id);

        if (cancelled) return;

        // Adjust this based on your actual backend response
        const payments = Array.isArray(data)
          ? data
          : data?.payments || [];

        setPaymentHistory(payments);
      } catch (err) {
        if (!cancelled) {
          setPaymentHistoryError(
            err?.response?.data?.message ||
            t("viewInvoice.paymentHistoryLoadFailed")
          );
        }
      } finally {
        if (!cancelled) {
          setPaymentHistoryLoading(false);
        }
      }
    };

    fetchPaymentHistory();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (autoPrint && invoice && !loading) {
      handleViewPdf();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint, loading]);

  const handlePaidCheckbox = () => {
    if (invoice.status === "PAID") return;
    setPaymentModalOpen(true);
  };

  const handlePaymentSaved = (summary) => {
    setInvoice((prev) => ({
      ...prev,
      status: summary.status,
      amountPaid: summary.totalPaid,
    }));

    // Update payment history immediately after saving
    setPaymentHistory(summary.payments || []);

    setPaymentModalOpen(false);
  };

  const handleSentToggle = async () => {
    // Only DRAFT <-> SENT is a manual toggle — PAID/OVERDUE/CANCELLED
    // shouldn't be silently reverted by unchecking this box.
    if (invoice.status !== "DRAFT" && invoice.status !== "SENT") return;
    const wasSent = invoice.status === "SENT";
    const prevStatus = invoice.status;
    setInvoice((prev) => ({ ...prev, status: wasSent ? "DRAFT" : "SENT" }));
    try {
      const { data } = wasSent
        ? await InvoiceService.markInvoiceUnsent(invoice.id)
        : await InvoiceService.markInvoiceSent(invoice.id);
      setInvoice(data); // server's version — includes the new history entry
    } catch (err) {
      setInvoice((prev) => ({ ...prev, status: prevStatus }));
      setActionError(err?.response?.data?.message || t("viewInvoice.updateFailed"));
    }
  };

  const handleSendInvoiceClick = () => {
    setSendPanelOpen((open) => !open);
  };

  const handleInvoiceSent = ({ method, target }) => {
    const methodLabelKey =
      method === "EMAIL"
        ? "viewInvoice.methodLabels.email"
        : method === "POST"
        ? "viewInvoice.methodLabels.post"
        : "viewInvoice.methodLabels.eInvoice";
    const methodLabel = t(methodLabelKey);
    if (method === "EMAIL") {
      setSendSuccessMessage(t("sendPanel.emailSentTo", { email: target }));
    } else if (method === "POST") {
      setSendSuccessMessage(t("sendPanel.postQueued"));
    } else if (method === "E_INVOICE") {
      setSendSuccessMessage(t("sendPanel.eInvoiceSentTo", { ref: target }));
    }
    setInvoice((prev) => ({
      ...prev,
      status: prev.status === "DRAFT" ? "SENT" : prev.status,
      history: [
        {
          label: t("viewInvoice.sentByTo", { method: methodLabel, target }),
          timestamp: new Date().toISOString(),
        },
        ...(prev.history || []),
      ],
    }));
    setSendPanelOpen(false);
  };

  const handleViewPdf = async () => {
    setActionError(null);
    const pdfWindow = window.open("", "_blank");
    if (pdfWindow) {
      pdfWindow.document.write(t("viewInvoice.generatingPdf"));
    }

    const node = invoiceDocRef.current;
    if (!node) return;

    try {
      // A4 ratio: height = width * 297 / 210
      const a4MinHeight = Math.round((node.offsetWidth * 297) / 210);

      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        // Only change the cloned copy used for the PDF, so the on-screen
        // invoice stays exactly as it is.
        onclone: (clonedDoc) => {
          const el = clonedDoc.querySelector(".invoice-paper");
          if (!el) return;
          el.style.boxSizing = "border-box";
          el.style.minHeight = `${a4MinHeight}px`;
          el.style.display = "flex";
          el.style.flexDirection = "column";

          // The items card (flex: 1) stretches, so totals and footer
          // boxes end up at the bottom of the A4 page.
        },
      });

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      } else {
        const scale = pageHeight / imgHeight;
        pdf.addImage(imgData, "PNG", 0, 0, imgWidth * scale, pageHeight);
      }

      const blobUrl = pdf.output("bloburl");

      if (pdfWindow) {
        pdfWindow.location.href = blobUrl;
      } else {
        pdf.save(`invoice-${invoice.invoiceNumber || invoice.id}.pdf`);
      }
    } catch (err) {
      console.error(err);
      if (pdfWindow) pdfWindow.close();
      setActionError(t("viewInvoice.pdfFailed"));
    }
  };

  const handleCredit = () => {
    onNavigate && onNavigate("creditInvoice", invoice.id);
  };

  const handleDuplicateClick = () => {
    setDuplicateConfirmOpen(true);
  };

  const handleConfirmDuplicate = () => {
    setDuplicateConfirmOpen(false);
    // The "newInvoice" route's component is expected to accept a
    // duplicateFromId param and pre-fill itself from that invoice —
    // see InvoiceForm's duplicateFromId prop.
    onNavigate && onNavigate("duplicateInvoice", invoice.id);
  };

  const handleGoToClient = () => {
    onNavigate && onNavigate("clientDetail", invoice.clientId);
  };

  if (loading) {
    return (
      <main className="content">
        <div className="loading-state">{t("invoiceForm.loadingInvoice")}</div>
      </main>
    );
  }

  if (error || !invoice) {
    return (
      <main className="content">
        <div className="error-state">{error || t("viewInvoice.notFound")}</div>
      </main>
    );
  }

  // ── Field mapping fixes ──────────────────────────────────────────
  // Backend returns `items`, not `lineItems`.
  const items = invoice.items || [];

  // Backend returns subtotal / taxAmount / totalAmount at the invoice
  // level (not net / vatAmount / total).
  const net = invoice.subtotal ?? 0;
  const vatAmount = invoice.taxAmount ?? 0;
  const grandTotal = invoice.totalAmount ?? 0;
  const rounding = invoice.roundingAmount || 0;

  // No single vatRate field on the invoice — derive it from the first
  // line item's taxPercent (falls back to 25 if there are no items).
  const vatRate = items[0]?.taxPercent ?? 25;

  // Our company name shown top-left on the invoice (falls back to the app brand)
  const companyName = invoice.companyName || BRAND_NAME;

  // Address entered when the client was created
  const clientAddressLines =
    invoice.billingAddressLines && invoice.billingAddressLines.length > 0
      ? invoice.billingAddressLines
      : [
          invoice.clientAddress?.careOf,
          invoice.clientAddress?.streetAddress,
          [invoice.clientAddress?.zipCode, invoice.clientAddress?.city]
            .filter(Boolean)
            .join(" "),
          invoice.clientAddress?.country,
        ].filter(Boolean);

  const history = invoice.history || [];

  const paymentEvents = paymentHistory.map((payment) => ({
    label: t("viewInvoice.paymentReceived", {
      amount: `${Number(payment.amountPaid || 0).toFixed(2)}${payment.cash ? ` ${t("paymentModal.cashSuffix")}` : ""}`,
    }),
    timestamp: payment.createdAt || payment.paymentDate || "",
    type: "PAYMENT",
    id: payment.id,
  }));
  const extraFields = invoice.extraFields || [];
  const taxDeductionApplied = Boolean(invoice.taxDeductionApplied);
  const isPaid = invoice.status === "PAID";
  const isSent = invoice.status !== "DRAFT" && invoice.status !== "CANCELLED";

  return (
    <main className="content invoice-view">
      <h1 className="invoice-page-title">
        {t("viewInvoice.title", { number: invoice.invoiceNumber })}
      </h1>
      {sendSuccessMessage && (
        <div className="send-banner send-banner-success">
          {sendSuccessMessage}
        </div>
      )}

      {sendPanelOpen && (
        <SendInvoicePanel
          invoice={invoice}
          onClose={() => setSendPanelOpen(false)}
          onSent={handleInvoiceSent}
        />
      )}

      <div className="invoice-view-grid">
        {/* ── Invoice document (layout matches the reference PDF) ── */}
        <section className="invoice-doc invoice-paper" ref={invoiceDocRef}>
          {/* Header: our company name on the left, document title on the right */}
          <div className="inv-header">
            <div className="inv-company-name">{companyName}</div>
            <div className="inv-title">{t("viewInvoice.docTitle")}</div>
          </div>

          {/* Invoice details + Bill to */}
          <div className="inv-top-row">
            <div className="inv-card inv-meta-card">
              <div className="inv-meta-grid">
                <div className="inv-meta-fields">
                  <div className="inv-meta-row">
                    <span className="inv-meta-label">{t("viewInvoice.meta.invoiceNo")}</span>
                    <span className="inv-meta-value">{invoice.invoiceNumber}</span>
                  </div>
                  <div className="inv-meta-row">
                    <span className="inv-meta-label">{t("viewInvoice.meta.clientNo")}</span>
                    <span className="inv-meta-value">{invoice.clientNumber ?? invoice.clientId}</span>
                  </div>
                  <div className="inv-meta-row">
                    <span className="inv-meta-label">{t("viewInvoice.meta.invoiceDate")}</span>
                    <span className="inv-meta-value">{invoice.invoiceDate}</span>
                  </div>
                  <div className="inv-meta-row">
                    <span className="inv-meta-label">{t("viewInvoice.meta.paymentTerms")}</span>
                    <span className="inv-meta-value">
                      {invoice.paymentTerms || t("invoiceForm.paymentTermsOptions.Net 30")}
                    </span>
                  </div>
                  <div className="inv-meta-row">
                    <span className="inv-meta-label">{t("viewInvoice.meta.paymentDue")}</span>
                    <span className="inv-meta-value is-bold">{invoice.dueDate}</span>
                  </div>
                </div>

                <div className="inv-meta-refs">
                  {invoice.yourReference && (
                    <div className="inv-ref-block">
                      <span className="inv-ref-label">{t("viewInvoice.meta.yourReference")}</span>
                      <span>{invoice.yourReference}</span>
                    </div>
                  )}
                  {invoice.ourReference && (
                    <div className="inv-ref-block">
                      <span className="inv-ref-label">{t("viewInvoice.meta.ourReference")}</span>
                      <span>{invoice.ourReference}</span>
                    </div>
                  )}
                </div>
              </div>

              <p className="inv-note">{t("viewInvoice.interestNote")}</p>
            </div>

            <div className="inv-card inv-billto-card">
              <div className="inv-billto-bar">{t("clients.detail.billTo")}</div>
              <div className="inv-billto-body">
                <strong>{invoice.clientName}</strong>
                {(invoice.billingAddressLines || []).map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </div>
          </div>

          {/* Items + totals. This card stretches, so the totals always
              sit at the bottom of the page like the reference. */}
          <div className="inv-card inv-items-card">
            <table className="inv-items-table">
              <thead>
                <tr>
                  <th>{t("viewInvoice.table.product")}</th>
                  <th>{t("viewInvoice.table.quantity")}</th>
                  <th>{t("viewInvoice.table.pricePerUnit")}</th>
                  <th>{t("viewInvoice.table.total")}</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td></td>
                    <td>1.00</td>
                    <td>0.00</td>
                    <td>0.00</td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.description}</td>
                      <td>
                        {Number(item.quantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        {item.unit ? ` ${item.unit}` : ""}
                      </td>
                      <td>{Number(item.unitPrice || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                      <td>{Number(item.lineTotal || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="inv-items-spacer" />

            <div className="inv-totals">
              <div className="inv-totals-line">
                <span className="inv-totals-label">{t("viewInvoice.totals.net")}</span>
                <span className="inv-totals-value">{formatKr(net)}</span>
              </div>
              <div className="inv-totals-line">
                <span className="inv-totals-label">
                  {t("viewInvoice.totals.vatCalculated", { rate: vatRate, net: formatKr(net) })}
                </span>
                <span className="inv-totals-value">{formatKr(vatAmount)}</span>
              </div>
              <div className="inv-totals-line">
                <span className="inv-totals-label">{t("viewInvoice.totals.rounding")}</span>
                <span className="inv-totals-value">{formatKr(rounding)}</span>
              </div>
            </div>

            {/* "More options" extra fields + tax deduction */}
            {(extraFields.length > 0 || taxDeductionApplied) && (
              <div className="inv-extra-fields">
                {extraFields.map((field, i) => (
                  <div className="inv-extra-line" key={i}>
                    <span className="inv-extra-label">
                      {t(EXTRA_FIELD_LABEL_KEYS[field.key] || field.key, { defaultValue: field.key })}
                    </span>
                    <div>{field.text}</div>
                  </div>
                ))}
                {taxDeductionApplied && (
                  <div className="inv-extra-line">
                    <span className="inv-extra-label">{t("invoiceForm.preliminaryTaxDeduction")}</span>
                    <div>{invoice.taxDeductionPercent}%</div>
                  </div>
                )}
              </div>
            )}

            <div className="inv-grand">
              <span>{t("viewInvoice.totals.totalDue")}</span>
              <span>{formatKr(grandTotal)}</span>
            </div>
          </div>

          {/* Company details footer */}
          <div className="inv-card inv-footer-card">
            <div className="inv-footer-cols">
              <div>
                <div className="inv-footer-label">{t("viewInvoice.footer.address")}</div>
                {clientAddressLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>

              {invoice.companySeat && (
                <div>
                  <div className="inv-footer-label">
                    {t("viewInvoice.footer.companySeat", { defaultValue: "Registered office" })}
                  </div>
                  <div>{invoice.companySeat}</div>
                </div>
              )}

              {(invoice.companyOrgNo || invoice.companyVatNo) && (
                <div>
                  {invoice.companyOrgNo && (
                    <>
                      <div className="inv-footer-label">
                        {t("viewInvoice.footer.orgNo", { defaultValue: "Org. no." })}
                      </div>
                      <div>{invoice.companyOrgNo}</div>
                    </>
                  )}
                  {invoice.companyVatNo && (
                    <div className="inv-footer-sub">
                      <div className="inv-footer-label">
                        {t("viewInvoice.footer.vatNo", { defaultValue: "VAT reg. no." })}
                      </div>
                      <div>{invoice.companyVatNo}</div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="inv-footer-label">{t("viewInvoice.footer.companyEmail")}</div>
                <div>{invoice.companyEmail}</div>
              </div>

              {invoice.companyBankgiro && (
                <div>
                  <div className="inv-footer-label">
                    {t("viewInvoice.footer.bankgiro", { defaultValue: "Bankgiro" })}
                  </div>
                  <div>{invoice.companyBankgiro}</div>
                </div>
              )}
            </div>

            {invoice.approvedForFTax && (
              <div className="inv-ftax">{t("viewInvoice.footer.approvedForFTax")}</div>
            )}
          </div>

          {/* Branding box */}
          <div className="inv-card inv-brand-card">
            <img src={companyLogo} alt="Company logo" className="inv-brand-icon" />
            <div>
              <div>{t("viewInvoice.footer.sentVia", { brand: BRAND_NAME })}</div>
              <div>{t("viewInvoice.footer.tagline")}</div>
            </div>
          </div>
        </section>

        {/* ── Sidebar ──────────────────────────────────────── */}
        <aside className="invoice-sidebar">
          {actionError && <div className="sidebar-error">{actionError}</div>}

          <button
            className={`btn btn-send ${isSent ? "btn-send-sent" : ""}`}
            onClick={handleSendInvoiceClick}
          >
            {t("invoices.rowActions.send")}
          </button>

          {!(isPaid && isSent) && (
            <button className="btn btn-outline" onClick={() => onNavigate && onNavigate("editInvoice", invoice.id)}>
              {t("viewInvoice.editInvoice")}
            </button>
          )}

          <nav className="sidebar-links">
            <button type="button" onClick={handleViewPdf}>
              <IconPrint /> {t("invoices.rowActions.viewPdf")}
            </button>
            <button type="button" onClick={handleDuplicateClick}>
              <IconDuplicate /> {t("invoices.rowActions.duplicate")}
            </button>
            <button type="button" onClick={handleCredit}>
              <IconTrash /> {t("invoices.rowActions.credit")}
            </button>
          </nav>

          <button type="button" className="sidebar-link go-to-client" onClick={handleGoToClient}>
            <IconClient /> {t("invoices.rowActions.goToClient")}
          </button>

          <div className="sidebar-flags">
            <label>
              <input
                type="checkbox"
                checked={isPaid}
                onClick={(e) => {
                  e.preventDefault();
                  handlePaidCheckbox();
                }}
                onChange={() => {}}
              />
              {t("viewInvoice.paid")}
            </label>
            <label>
              <input type="checkbox" checked={isSent} onChange={handleSentToggle} />
              {t("viewInvoice.sent")}
            </label>
          </div>

          <div className="sidebar-history">
            <div className="history-heading">
              <IconHistory /> {t("viewInvoice.history")}
            </div>

            {paymentHistoryLoading ? (
              <p className="history-empty">
                {t("viewInvoice.loadingPaymentHistory")}
              </p>
            ) : paymentHistoryError ? (
              <p className="history-empty">
                {paymentHistoryError}
              </p>
            ) : history.length === 0 && paymentEvents.length === 0 ? (
              <p className="history-empty">
                {t("viewInvoice.noHistory")}
              </p>
            ) : (
              <>
                {/* Existing invoice history */}
                {history.map((event, i) => (
                  <div className="history-entry" key={`history-${i}`}>
                    <div className="history-label">
                      {event.label}
                    </div>

                    <div className="history-timestamp">
                      {formatHistoryTimestamp(event.timestamp)}
                    </div>
                  </div>
                ))}

                {/* Payment history */}
                {paymentEvents.map((event, i) => (
                  <div
                    className="history-entry"
                    key={`payment-${event.id ?? i}`}
                  >
                    <div className="history-label">
                      {event.label}
                    </div>

                    <div className="history-timestamp">
                      {formatHistoryTimestamp(event.timestamp)}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </aside>
      </div>

      {paymentModalOpen && (
        <PaymentModal
          invoice={invoice}
          onClose={() => setPaymentModalOpen(false)}
          onSaved={handlePaymentSaved}
        />
      )}

      {duplicateConfirmOpen && (
        <ConfirmDialog
          message={t("invoices.duplicateConfirmMessage")}
          onCancel={() => setDuplicateConfirmOpen(false)}
          onConfirm={handleConfirmDuplicate}
        />
      )}
    </main>
  );
}