import { NextResponse } from "next/server";

// Receives CSP violation reports (both legacy application/csp-report and
// Reporting API application/reports+json). Logs a compact structured line
// to the server console (visible in Vercel Functions logs) and returns 204.
// No external services, no storage of personal data beyond the report fields.
const NOISE = ["chrome-extension://", "safari-extension://", "moz-extension://", "safari-web-extension://"];

function summarize(report: Record<string, unknown>): Record<string, unknown> | null {
  const blocked = String(report["blocked-uri"] ?? report.blockedURL ?? "");
  if (NOISE.some((prefix) => blocked.startsWith(prefix))) return null;
  return {
    directive: report["violated-directive"] ?? report.effectiveDirective ?? null,
    blockedUri: blocked.slice(0, 300),
    documentUri: String(report["document-uri"] ?? report.documentURL ?? "").slice(0, 300),
    disposition: report.disposition ?? "report",
  };
}

export async function POST(request: Request) {
  try {
    const text = (await request.text()).slice(0, 20000);
    const parsed: unknown = JSON.parse(text);
    const reports: Record<string, unknown>[] = [];
    if (Array.isArray(parsed)) {
      // Reporting API: [{ type: "csp-violation", body: {...} }]
      for (const item of parsed) {
        const body = (item as Record<string, unknown>)?.body;
        if (body && typeof body === "object") reports.push(body as Record<string, unknown>);
      }
    } else if (parsed && typeof parsed === "object") {
      const body = (parsed as Record<string, unknown>)["csp-report"];
      reports.push((body && typeof body === "object" ? body : parsed) as Record<string, unknown>);
    }
    for (const report of reports.slice(0, 10)) {
      const line = summarize(report);
      if (line) console.warn("[csp-report]", JSON.stringify(line));
    }
  } catch {
    // Malformed report bodies are ignored; the endpoint must never error visibly.
  }
  return new NextResponse(null, { status: 204 });
}
