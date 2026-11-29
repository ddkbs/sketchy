import { createRoot } from "react-dom/client";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "./index.css";
import App from "./App";

const page = location.pathname.replace(/\/$/, "").endsWith("/docs") ? "docs" : "home";

// No StrictMode: the demo viewer connects once per mount.
createRoot(document.getElementById("root")!).render(<App page={page} />);
