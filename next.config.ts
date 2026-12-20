import type { NextConfig } from "next";

// Content-Security-Policy in Report-Only mode (phase 1).
// Origins inventoried from code + live site on 2026-12-20:
// - GTM (www.googletagmanager.com) loads GA4 (*.google-analytics.com) and Meta Pixel (connect.facebook.net, www.facebook.com)
// - Instagram wall images: behold.pictures, cdn2.behold.pictures, *.cdninstagram.com
// - Product images: htxxawoyysmxzlxdwgng.supabase.co (verified on live /shop)
// - HYP payment is a full-page redirect to pay.hyp.co.il (navigation is not CSP-controlled; form-action kept defensively)
// - Fonts are self-hosted via next/font; Storely API is server-side only (/api/storely/* same-origin)
// COEP is intentionally NOT set: require-corp would break cross-origin images (cdninstagram/behold send no CORP).
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://analytics.google.com https://connect.facebook.net https://www.facebook.com",
  "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://www.facebook.com https://behold.pictures https://cdn2.behold.pictures https://*.cdninstagram.com https://htxxawoyysmxzlxdwgng.supabase.co",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "frame-src https://www.googletagmanager.com",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "form-action 'self' https://pay.hyp.co.il",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
  "report-uri /api/csp-report",
  "report-to csp-endpoint",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
  { key: "Reporting-Endpoints", value: 'csp-endpoint="/api/csp-report"' },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(self), fullscreen=(self), autoplay=(self)",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // includeSubDomains verified 2026-12-20: apex + www serve HTTPS; no other web subdomains resolve.
  // preload intentionally omitted (removal from the preload list is slow; revisit after months of stability).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Allow an isolated preview build alongside an existing development server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "behold.pictures", pathname: "/**" },
      { protocol: "https", hostname: "cdn2.behold.pictures", pathname: "/**" },
      { protocol: "https", hostname: "*.cdninstagram.com", pathname: "/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
