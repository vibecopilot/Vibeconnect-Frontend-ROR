import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import OtpAndQr from "./pages/OtpAndQr.jsx";

const AppWithProviders = lazy(() => import("./AppWithProviders.jsx"));

const path = window.location.pathname;
const isQrPage = path === "/otp-qr" || path === "/q";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    {isQrPage ? (
      <OtpAndQr />
    ) : (
      <Suspense
        fallback={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "40vh",
              width: "100%",
            }}
          >
            Loading...
          </div>
        }
      >
        <AppWithProviders />
      </Suspense>
    )}
  </BrowserRouter>
);
