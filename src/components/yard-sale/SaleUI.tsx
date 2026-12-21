import { useEffect, useState, type ReactNode } from "react";
import items from "../../data/yard-sale.json";
import styles from "./Shelf.module.css";
export type Item = (typeof items)[number];
export const referenceAmount = (item: Item) => item.purchasePrice ?? item.retailPrice;
export const money = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
export function priceCalculation(item: Item, asOf: string) {
  const base = referenceAmount(item);
  if (base == null || item.askingPrice != null) return null;
  const [year, month, day] = (item.purchasedAt ?? "").split("-").map(Number);
  const [endYear, endMonth, endDay] = asOf.split("-").map(Number);
  let years = year ? endYear - year : 0;
  if (month && (endMonth < month || (endMonth === month && day && endDay < day))) years--;
  years = Math.max(0, years);
  const depreciationPercent = Math.min(years * 10, 80);
  const discount = Math.round(base * .4);
  const afterDiscount = Math.round(base - discount);
  const depreciation = Math.round(afterDiscount * depreciationPercent / 100);
  return { base, discount, afterDiscount, years, depreciationPercent, depreciation, total: afterDiscount - depreciation };
}
export const saleAmount = (item: Item, asOf: string) => item.askingPrice ?? priceCalculation(item, asOf)?.total ?? null;
export const price = (item: Item, asOf: string) => { if (item.availability === "sold") return "SOLD"; const amount = saleAmount(item, asOf); return amount != null ? money(amount) : "Ask for price"; };
// Availability follows the seller's local calendar, not a visitor's timezone.
export function useAvailabilityToday(fallback: string) {
  const [today, setToday] = useState(fallback);
  useEffect(() => {
    const update = () => {
      const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
      setToday(`${part("year")}-${part("month")}-${part("day")}`);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return today;
}
export function isAvailableNow(item: Item, today: string) {
  return item.availability === "available" && item.availableFrom != null && item.availableFrom <= today;
}
export function availabilityLabel(item: Item, today: string) {
  if (item.availability === "sold") return "SOLD";
  const date = item.availableFrom && new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${item.availableFrom}T00:00:00Z`));
  if (item.availability === "tentative") return date ? `Availability to confirm · earliest ${date}` : "Availability to confirm";
  if (!date) return "Availability to confirm";
  return isAvailableNow(item, today) ? "Available now (tentative)" : `Available from ${date} (tentative)`;
}
export function purchaseAge(purchasedAt: string | null, today: string) {
  if (!purchasedAt) return null;
  const [year, month, day] = purchasedAt.split("-").map(Number);
  if (!month) return `Bought in ${year} (approx.)`;
  const [endYear, endMonth, endDay] = today.split("-").map(Number);
  let months = (endYear - year) * 12 + endMonth - month;
  if (day && endDay < day) months--;
  months = Math.max(0, months);
  if (!months) return "Bought less than a month ago";
  const years = Math.floor(months / 12), remainder = months % 12;
  const age = [years && `${years} ${years === 1 ? "year" : "years"}`, remainder && `${remainder} ${remainder === 1 ? "month" : "months"}`].filter(Boolean).join(", ");
  return `Bought about ${age} ago`;
}
export function Shell({ children }: { children: ReactNode }) { return <main className={styles.room}><div className={styles.inner}>{children}</div></main>; }
export function Photo({ item, large = false, onImageError }: { item: Item; large?: boolean; onImageError?: () => void }) {
  const [failed, setFailed] = useState(false);
  return <div className={styles.photo} data-sale-photo>{item.imageUrl && !failed ? <img src={item.imageUrl} alt={`${item.slug === "used-car" ? "Edited photo" : "Reference photo"}: ${item.name}`} loading={large ? "eager" : "lazy"} fetchPriority={large ? "high" : "auto"} decoding="async" referrerPolicy="no-referrer" onError={() => { setFailed(true); onImageError?.(); }} /> : <div className={styles.photoPlaceholder}><span aria-hidden="true" className={styles.placeholderIcon}>{{ "Electronics": "⌁", "Kitchen": "♨", "Furniture": "⌂", "Home appliances": "✦", "Bedroom & decor": "❧", "Vehicles": "◉" }[item.category] || "✦"}</span><span>Illustration · photo to follow</span></div>}</div>;
}
