import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import items from "../../data/yard-sale.json";
import { Photo, Shell, price, money, saleAmount, referenceAmount, useAvailabilityToday, isAvailableNow, availabilityLabel, purchaseAge } from "../../components/yard-sale/SaleUI";
import styles from "../../components/yard-sale/Shelf.module.css";

const categories = [...new Set(items.map((item) => item.category))];
const catalogueNumbers = new Map(items.map((item, index) => [item.slug, index + 1]));

export function getStaticProps() { return { props: { asOf: new Date().toISOString().slice(0, 10) } }; }

export default function YardSale({ asOf }: { asOf: string }) {
  const [search, setSearch] = useState("");
  const today = useAvailabilityToday(asOf);
  const router = useRouter();
  const [sort, setSort] = useState<"default" | "ascending" | "descending" | "availability">("default");
  const categorySlug = (name: string) => name.toLowerCase().replace(/ & /g, "-").replace(/\s+/g, "-");
  const category = categories.find((name) => categorySlug(name) === router.query.category) ?? "All categories";
  function setCategory(name: string) {
    const query = { ...router.query };
    if (name === "All categories") delete query.category;
    else query.category = categorySlug(name);
    void router.push({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }
  const nowOnly = router.query.availability === "now";
  function setNowOnly(now: boolean) {
    const query = { ...router.query };
    if (now) query.availability = "now";
    else delete query.availability;
    void router.push({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }
  const soldCount = items.filter((item) => item.availability === "sold").length;
  const matching = items.filter((item) => (category === "All categories" || item.category === category) && `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(search.toLowerCase().trim()));
  const filtered = matching.filter((item) => !nowOnly || isAvailableNow(item, today));
  const nextDate = matching.filter((item) => item.availability === "available" && item.availableFrom != null && item.availableFrom > today).map((item) => item.availableFrom!).sort()[0];
  const daysUntilNext = nextDate ? Math.round((Date.parse(`${nextDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) : null;
  const availableItems = filtered.filter((item) => item.availability !== "sold");
  const pricedItems = availableItems.filter((item) => saleAmount(item, asOf) != null);
  const comparableItems = pricedItems.filter((item) => referenceAmount(item) != null);
  const sellingTotal = pricedItems.reduce((sum, item) => sum + saleAmount(item, asOf)! * item.quantity, 0);
  const originalTotal = comparableItems.reduce((sum, item) => sum + referenceAmount(item)! * item.quantity, 0);
  const comparableSellingTotal = comparableItems.reduce((sum, item) => sum + saleAmount(item, asOf)! * item.quantity, 0);
  if (sort !== "default") filtered.sort((a, b) => {
    if (sort === "availability") {
      const aDate = a.availability === "available" ? a.availableFrom : null;
      const bDate = b.availability === "available" ? b.availableFrom : null;
      return aDate && bDate ? aDate.localeCompare(bDate) : aDate ? -1 : bDate ? 1 : 0;
    }
    const aPrice = a.availability === "sold" ? null : saleAmount(a, asOf), bPrice = b.availability === "sold" ? null : saleAmount(b, asOf);
    if (aPrice == null) return bPrice == null ? 0 : 1;
    if (bPrice == null) return -1;
    return sort === "ascending" ? aPrice - bPrice : bPrice - aPrice;
  });
  return <><Head><title>Moving sale | bogas04</title><meta name="robots" content="noindex, nofollow" /></Head><Shell>
    <header className={styles.intro}><p className={styles.eyebrow}>Friends &amp; family</p><h1>Moving sale</h1><p>Friends and family prices, adjusted for age and use.</p></header>
    <div className={styles.toolbar}><div><h2>Browse the catalogue</h2><p aria-live="polite">{soldCount}/{items.length} sold · {filtered.length} {filtered.length === 1 ? "listing" : "listings"} shown · Prices are indicative</p></div></div>
    {filtered.length > 0 && <div className={styles.savings} aria-live="polite">
      <p>Unsold total <strong>{money(sellingTotal)}</strong>{comparableItems.length > 0 && <> <span aria-hidden="true"> · </span> Comparable ({comparableItems.length}/{availableItems.length}) <del>{money(originalTotal)}</del> → <strong>{money(comparableSellingTotal)}</strong> <span aria-hidden="true"> · </span> Saved {money(originalTotal - comparableSellingTotal)}</>}</p>
      <details><summary>About these prices</summary><p>For {comparableItems.length} of {availableItems.length} unsold listings, the original or new retail reference is known; quantities are included. The unsold total includes all priced items. Most estimates start at 40% off, then subtract 10% of the discounted price per completed year of use (up to 80%); some are priced individually.</p></details>
    </div>}
    <div className={styles.availabilityFilters} role="group" aria-label="Filter by availability"><button type="button" className={styles.pill} aria-pressed={!nowOnly} onClick={() => setNowOnly(false)}>All items</button><button type="button" className={styles.pill} aria-pressed={nowOnly} onClick={() => setNowOnly(true)}>Available now</button></div>
    <div className={styles.filters}><div className={styles.categories} role="group" aria-label="Filter by category">{["All categories", ...categories].map((name) => <button type="button" key={name} className={styles.pill} aria-pressed={category === name} onClick={() => setCategory(name)}>{name === "All categories" ? "All" : name}</button>)}</div><label className={styles.sortControls}><span className={styles.visuallyHidden}>Sort items</span><select className={styles.sortSelect} value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="default">Sort: default</option><option value="ascending">Price: low to high</option><option value="descending">Price: high to low</option><option value="availability">Earliest available</option></select></label><label className={styles.search}><span className={styles.visuallyHidden}>Search the collection</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items…" /></label></div>
    <div className={styles.bookcase}>{filtered.length ? <ul className={styles.shelf}>{filtered.map((item) => <li className={styles.slot} key={item.slug}><Link href={`/yard-sale/${item.slug}/`} prefetch={false} className={`${styles.book} ${item.availability === "sold" ? styles.soldBook : ""}`}><div className={styles.itemMeta}><span>{item.category}</span><span>No. {String(catalogueNumbers.get(item.slug)).padStart(2, "0")}</span></div><h3>{item.name}</h3><Photo item={item} /><div className={styles.badges}>{item.availability !== "sold" && <span className={styles.quantity}>Qty {item.quantity}</span>}{item.availability !== "sold" && <span className={styles.status}>{availabilityLabel(item, today)}</span>}{item.availability !== "sold" && purchaseAge(item.purchasedAt, today) && <span className={styles.age}>{purchaseAge(item.purchasedAt, today)}</span>}</div><span className={styles.price}>{item.availability !== "sold" && referenceAmount(item) != null && <del className={styles.originalPrice}>{money(referenceAmount(item)!)}</del>}{item.availability !== "sold" && item.priceNote && <span className={styles.estimate}>Estimate · </span>}{price(item, asOf)}{item.availability !== "sold" && item.quantity > 1 ? " each" : ""}</span></Link></li>)}</ul> : <div className={styles.empty}><p>No items match these filters.</p>{nowOnly && daysUntilNext != null && <p>First item available in {daysUntilNext} {daysUntilNext === 1 ? "day" : "days"}. <button type="button" className={styles.showAll} onClick={() => setNowOnly(false)}>Show all items</button></p>}</div>}</div>
    <p className={styles.note}>Availability dates are tentative and may change. Prices are provisional. Crossed-out amounts show the original purchase price when known, otherwise a new retail reference; some links and estimates use comparable products. Photos are references unless otherwise noted.</p>
  </Shell></>;
}
