export function resolveVideoSrc(item) {
  const gId = item.GId;
  if (gId.startsWith("/public/")) {
    return `http://faithbit.s3.amazonaws.com${gId}`;
  }
  if (gId.startsWith("/MM/")) {
    const host = window.location.hostname;
    const base =
      host === "localhost" || host === "127.0.0.1"
        ? `http://localhost:${window.location.port || "8089"}`
        : window.location.origin;
    return base + gId;
  }
  return `https://drive.google.com/uc?export=download&id=${gId}`;
}