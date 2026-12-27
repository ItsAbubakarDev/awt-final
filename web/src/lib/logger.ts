import pino from "pino";

/**
 * Structured JSON logger (pino). One base logger; each request gets a child logger that carries its
 * correlationId, so every log line of that request can be joined by `grep <id>`.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "cui-booking-web" },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export const CORRELATION_HEADER = "x-correlation-id";

export function requestLogger(headers: Headers) {
  return logger.child({ correlationId: headers.get(CORRELATION_HEADER) ?? "none" });
}
