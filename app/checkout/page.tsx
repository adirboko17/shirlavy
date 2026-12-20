import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutPage } from "@/components/checkout";
import "../checkout.css";

export const metadata: Metadata = { title: "תשלום", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <CheckoutPage />
    </Suspense>
  );
}
