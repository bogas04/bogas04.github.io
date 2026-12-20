import { useState, type ReactNode } from "react";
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
export function usedFor(purchasedAt: string | null, asOf: string) {
  if (!purchasedAt) return "To be confirmed";
  const [year, month] = purchasedAt.split("-").map(Number);
  if (!month) return `Bought in ${year} (approx.)`;
  const [endYear, endMonth] = asOf.split("-").map(Number);
  const months = Math.max(0, (endYear - year) * 12 + endMonth - month);
  const years = Math.floor(months / 12), remainder = months % 12;
  return months === 0 ? "Less than a month (since purchase)" : `${years ? `${years} ${years === 1 ? "year" : "years"}` : ""}${years && remainder ? ", " : ""}${remainder ? `${remainder} ${remainder === 1 ? "month" : "months"}` : ""} (approx. since purchase)`;
}
export function Shell({ children }: { children: ReactNode }) { return <main className={styles.room}><div className={styles.inner}>{children}</div></main>; }
export function Photo({ item }: { item: Item; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <div className={styles.photo} data-sale-photo>{item.imageUrl && !failed ? <img src={item.imageUrl} alt={`${item.slug === "used-car" ? "Edited photo" : "Reference photo"}: ${item.name}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <div className={styles.photoPlaceholder}><span aria-hidden="true" className={styles.placeholderIcon}>{{ "Electronics": "⌁", "Kitchen": "♨", "Furniture": "⌂", "Home appliances": "✦", "Bedroom & decor": "❧", "Vehicles": "◉" }[item.category] || "✦"}</span><span>Illustration · photo to follow</span></div>}</div>;
}
