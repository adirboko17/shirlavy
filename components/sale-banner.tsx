import Link from "next/link";

export function SaleBanner() {
  return (
    <div style={{ maxWidth: 1240, marginInline: "auto", padding: "22px clamp(18px, 4vw, 40px) 2px" }}>
      <Link href="/shop" aria-label="מבצע סוף שנה בחנות: 25% הנחה בקניית שני מוצרים" style={{ display: "block" }}>
        <img
          src="/slots/sale-banner-2026.webp?v=20270103"
          alt="מבצע סוף שנה: 25% הנחה בקניית שני מוצרים על מגוון מוצרים, למשך 48 שעות בלבד, בתוקף עד 3.1.27"
          width={2480}
          height={992}
          style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
        />
      </Link>
    </div>
  );
}
