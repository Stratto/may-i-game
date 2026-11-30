import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ClaudeApp.jsx";

// If a screen can't draw, say so and keep the scores in reach, instead of a blank page.
class Safety extends React.Component {
  constructor(p) { super(p); this.state = { broke: false }; }
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(e) { console.error(e); }
  render() {
    if (!this.state.broke) return this.props.children;
    const ce = React.createElement;
    const save = () => {
      let raw = ""; try { raw = [localStorage.getItem("mayi:v5"), localStorage.getItem("mayi:apart:v1")].filter(Boolean).join("\n"); } catch (e) {}
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
      a.download = "may-i-saved-data.json"; document.body.appendChild(a); a.click(); a.remove();
    };
    return ce("main", { className: "kit safety", role: "alert" }, ce("h1", null, "Something went wrong"),
      ce("p", null, "Your scores are still on this phone. Reload to carry on, or save a copy first."),
      ce("button", { className: "kb", onClick: () => location.reload() }, "Reload"),
      ce("button", { className: "kb cream", onClick: save }, "Save a copy"));
  }
}

createRoot(document.getElementById("root")).render(React.createElement(Safety, null, React.createElement(App)));

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
