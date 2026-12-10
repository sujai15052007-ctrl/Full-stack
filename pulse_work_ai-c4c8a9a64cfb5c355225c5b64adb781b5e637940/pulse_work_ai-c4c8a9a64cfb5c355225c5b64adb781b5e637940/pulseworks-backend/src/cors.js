const defaultFrontendOrigins = "http://localhost:5173,http://127.0.0.1:5173";

export function createOriginValidator(configuredOrigins = process.env.FRONTEND_ORIGIN) {
  const isProduction = process.env.NODE_ENV === "production";
  const allowedOrigins = new Set(
    (configuredOrigins ?? (isProduction ? "" : defaultFrontendOrigins))
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  return (origin) => {
    if (!origin || allowedOrigins.has(origin)) return true;
    if (isProduction) return false;

    try {
      const url = new URL(origin);
      return url.protocol === "http:"
        && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
        && url.origin === origin;
    } catch {
      return false;
    }
  };
}
