import { Buffer } from "buffer";

globalThis.global = globalThis;
globalThis.Buffer = Buffer;
globalThis.process = {
  env: {},
  nextTick: (cb) => setTimeout(cb, 0),
};

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
