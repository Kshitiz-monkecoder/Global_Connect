"use client";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const button: React.CSSProperties = {
    border: "none",
    borderRadius: "9999px",
    background: "#e8a63c",
    color: "#123322",
    cursor: "pointer",
    fontSize: "0.875rem",
    fontWeight: 600,
    padding: "0.75rem 1.5rem",
  };

  return (
    <html lang="en">
      <body
        style={{
          alignItems: "center",
          background: "#f8f6f1",
          color: "#16241c",
          display: "flex",
          fontFamily: "system-ui, sans-serif",
          justifyContent: "center",
          margin: 0,
          minHeight: "100vh",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <main>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ color: "#5c685f", fontSize: "0.875rem", margin: "0.75rem 0 1.25rem" }}>
            We couldn&apos;t load this page. Please try again.
          </p>
          <button type="button" style={button} onClick={() => reset()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
