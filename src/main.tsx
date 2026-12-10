import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { BackendProvider } from "./context/BackendContext";
import "./styles.css";
import "./home-background.css";
import "./navbar.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <BackendProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BackendProvider>
    </BrowserRouter>
  </StrictMode>,
);
