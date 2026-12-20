import type { Metadata } from "next";
import { PaymentReturn } from "@/components/payment-return";
import "../../checkout.css";

export const metadata: Metadata = { title: "אישור תשלום", robots: { index: false, follow: false } };

export default function Page() {
  return <PaymentReturn />;
}
