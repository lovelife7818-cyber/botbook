import "./polyfills";

// Dynamic import so polyfills.ts is guaranteed to run before any module
// that pulls in @solana/web3.js (see polyfills.ts).
import("./App").then(({ default: App }) => {
  import("react").then(React => {
    import("react-dom/client").then(({ createRoot }) => {
      createRoot(document.getElementById("root")!).render(
        React.createElement(React.StrictMode, null, React.createElement(App)),
      );
    });
  });
});
