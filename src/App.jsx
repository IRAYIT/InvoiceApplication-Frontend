import { useState } from "react";
import Sidebar from "./Components/Sidebar";
import { useAuth } from "./Pages/auth/authContext";
import AuthGate from "./Pages/auth/AuthGate";
import ChangePassword from "./Pages/auth/ChangePassword";

import ManageClients from "./Pages/clients/ManageClients";
import ClientForm from "./Pages/clients/ClientForm";
import ClientDetail from "./Pages/clients/ClientDetail";
import EditClientForm from "./Pages/clients/EditClientForm";

import ManageInvoices from "./Pages/Invoices/ManageInvoices";
import InvoiceForm from "./Pages/Invoices/InvoiceForm";
import EditInvoice from "./Pages/Invoices/EditInvoice";
import ViewInvoice from "./Pages/Invoices/Viewinvoice";

import EstimateForm from "./Pages/estimates/EstimateForm";
import ManageEstimates from "./Pages/estimates/ManageEstimates";
import EstimateDetail from "./Pages/estimates/EstimateDetail";

import ManageOrders from "./Pages/orders/ManageOrders";
import OrderForm from "./Pages/orders/Orderform";

import ManageProducts from "./Pages/Products/ManageProducts";
import ProductDetail from "./Pages/Products/Productdetail";
import "./App.css";

function getInitialRouteFromUrl() {
  const invoiceMatch = window.location.pathname.match(/^\/invoices\/([^/]+)\/?$/);

  if (invoiceMatch) {
    const rawId = invoiceMatch[1];
    const id = /^\d+$/.test(rawId) ? Number(rawId) : rawId;
    return { page: "viewInvoice", id };
  }

  const estimateMatch = window.location.pathname.match(/^\/estimates\/([^/]+)\/?$/);

  if (estimateMatch) {
    const rawId = estimateMatch[1];
    const id = /^\d+$/.test(rawId) ? Number(rawId) : rawId;
    return { page: "estimateDetail", id };
  }

  return null;
}

const initialRoute = getInitialRouteFromUrl();

function App() {
  const [activePage, setActivePage] = useState(initialRoute?.page ?? "invoices");
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [selectedEstimateId, setSelectedEstimateId] = useState(
    initialRoute?.page === "estimateDetail" ? initialRoute.id : null
  );

  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState(
    initialRoute?.page === "viewInvoice" ? initialRoute.id : null
  );

  const [pendingInvoiceClient, setPendingInvoiceClient] = useState(null);
  const [pendingOrderClient, setPendingOrderClient] = useState(null);

  const { user, loading } = useAuth();

  // Not logged in yet: show the login / register screens instead of the app.
  if (loading) {
    return (
      <div className="auth-loading" role="status">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const navigate = (page, id = null, extra = null) => {
    if (page === "clientDetail" || page === "editClient") {
      setSelectedClientId(id);
    }

    if (page === "productDetail") {
      setSelectedProductId(id);
    }

    if (
      page === "editEstimate" ||
      page === "estimateDetail" ||
      page === "duplicateEstimate"
    ) {
      setSelectedEstimateId(id);
    }

    if (page === "editOrder") {
      setSelectedOrderId(id);
    }

    if (
      page === "viewInvoice" ||
      page === "editInvoice" ||
      page === "duplicateInvoice"
    ) {
      setSelectedInvoiceId(id);
    }

    if (page === "newInvoice") {
      setPendingInvoiceClient(extra?.client ?? null);
    }

    if (page === "newOrder") {
      setPendingOrderClient(extra?.client ?? null);
    }

    setActivePage(page);
  };

  const renderPage = () => {
    switch (activePage) {
      case "clients":
        return <ManageClients onNavigate={navigate} />;

      case "newClient":
        return <ClientForm onNavigate={navigate} />;

      case "clientDetail":
        return (
          <ClientDetail
            clientId={selectedClientId}
            onNavigate={navigate}
          />
        );

      case "editClient":
        return (
          <EditClientForm
            clientId={selectedClientId}
            onNavigate={navigate}
          />
        );

      case "invoices":
        return <ManageInvoices onNavigate={navigate} />;

      case "newInvoice":
        return (
          <InvoiceForm
            onNavigate={navigate}
            client={pendingInvoiceClient}
          />
        );

      case "viewInvoice":
        return (
          <ViewInvoice
            invoiceId={selectedInvoiceId}
            onNavigate={navigate}
          />
        );

      case "editInvoice":
        return (
          <EditInvoice
            invoiceId={selectedInvoiceId}
            onNavigate={navigate}
            onEditClient={(clientId) => navigate("editClient", clientId)}
          />
        );

      case "duplicateInvoice":
        return (
          <InvoiceForm
            duplicateFromId={selectedInvoiceId}
            onNavigate={navigate}
          />
        );

      case "estimates":
        return <ManageEstimates onNavigate={navigate} />;

      case "newEstimate":
        return <EstimateForm onNavigate={navigate} />;

      case "editEstimate":
        return (
          <EstimateForm
            estimateId={selectedEstimateId}
            onNavigate={navigate}
          />
        );

      case "estimateDetail":
        return (
          <EstimateDetail
            estimateId={selectedEstimateId}
            onNavigate={navigate}
          />
        );

      case "duplicateEstimate":
        return (
          <EstimateForm
            duplicateFromId={selectedEstimateId}
            onNavigate={navigate}
          />
        );

      // "orders" mirrors the estimates/invoices pattern: a list page
      // plus a shared OrderForm reused for both create and edit.
      case "orders":
        return <ManageOrders onNavigate={navigate} />;

      case "newOrder":
        return (
          <OrderForm
            onNavigate={navigate}
            client={pendingOrderClient}
          />
        );

      case "editOrder":
        return (
          <OrderForm
            orderId={selectedOrderId}
            onNavigate={navigate}
          />
        );

      case "products":
        return <ManageProducts onNavigate={navigate} />;

      case "newProduct":
        return <ProductDetail onNavigate={navigate} />;

      case "productDetail":
        return (
          <ProductDetail
            productId={selectedProductId}
            onNavigate={navigate}
          />
        );

      case "changePassword":
        return <ChangePassword />;

      default:
        return <ManageInvoices onNavigate={navigate} />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={navigate} />
      {renderPage()}
    </div>
  );
}

export default App;