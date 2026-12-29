import Link from "next/link";

export function SaleBanner() {
  return (
    <div style={{ maxWidth: 1240, marginInline: "auto", padding: "22px clamp(18px, 4vw, 40px) 2px" }}>
      <Link href="/shop" aria-label="מבצע סוף שנה בחנות: 50% הנחה על המוצר השני" style={{ display: "block" }}>
        <img
          src="/slots/sale-banner-2026.webp"
          alt="מבצע סוף שנה: 50% הנחה על המוצר השני, למשך 48 שעות בלבד, בתוקף עד 31.12.26"
          width={1120}
          height={448}
          style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
        />
      </Link>
    </div>
  );
}
