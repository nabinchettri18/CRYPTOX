export default function Home() {
  return (
    <main style={{ margin: 0, padding: 0, width: "100%", height: "100dvh", overflow: "hidden", background: "#000" }}>
      <iframe
        title="CryptoX P2P Preview"
        src="/cryptox-preview.html"
        style={{ display: "block", border: 0, width: "100%", height: "100dvh", background: "#000" }}
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );
}
