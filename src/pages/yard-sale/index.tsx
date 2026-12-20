import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import items from "../../data/yard-sale.json";
import { Photo, Shell, price, money, saleAmount, referenceAmount } from "../../components/yard-sale/SaleUI";
import styles from "../../components/yard-sale/Shelf.module.css";

export function getStaticProps() { return { props: { asOf: new Date().toISOString().slice(0, 10) } }; }

export default function YardSale({ asOf }: { asOf: string }) {
  const [search, setSearch] = useState("");
  const router = useRouter();
  const [sort, setSort] = useState<"default" | "ascending" | "descending">("default");
  const categories = [...new Set(items.map((item) => item.category))];
  const categorySlug = (name: string) => name.toLowerCase().replace(/ & /g, "-").replace(/\s+/g, "-");
  const category = categories.find((name) => categorySlug(name) === router.query.category) ?? "All categories";
  function setCategory(name: string) {
    const query = { ...router.query };
    if (name === "All categories") delete query.category;
    else query.category = categorySlug(name);
    void router.push({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }
  const soldCount = items.filter((item) => item.availability === "sold").length;
  const filtered = items.filter((item) => (category === "All categories" || item.category === category) && `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(search.toLowerCase().trim()));
  const availableItems = filtered.filter((item) => item.availability !== "sold");
  const pricedItems = availableItems.filter((item) => saleAmount(item, asOf) != null);
  const comparableItems = pricedItems.filter((item) => referenceAmount(item) != null);
  const sellingTotal = pricedItems.reduce((sum, item) => sum + saleAmount(item, asOf)! * item.quantity, 0);
  const originalTotal = comparableItems.reduce((sum, item) => sum + referenceAmount(item)! * item.quantity, 0);
  const comparableSellingTotal = comparableItems.reduce((sum, item) => sum + saleAmount(item, asOf)! * item.quantity, 0);
  if (sort !== "default") filtered.sort((a, b) => {
    const aPrice = a.availability === "sold" ? null : saleAmount(a, asOf), bPrice = b.availability === "sold" ? null : saleAmount(b, asOf);
    if (aPrice == null) return bPrice == null ? 0 : 1;
    if (bPrice == null) return -1;
    return sort === "ascending" ? aPrice - bPrice : bPrice - aPrice;
  });
  return <><Head><title>Moving sale | bogas04</title><meta name="robots" content="noindex, nofollow" /></Head><Shell>
    <header><div className={styles.masthead}><span>bogas04 · moving sale</span><span>A collection of {items.length} things</span></div>
      <div className={styles.intro}><p className={styles.eyebrow}>Friends & family</p><h1>Moving sale</h1><p>Friends and family prices are provisional: 40% off, plus 10% per completed year of use on the discounted price (up to 80%). Some items are priced individually.</p></div>
    </header>
    <div className={styles.toolbar}><div><h2>Browse the shelf</h2><p aria-live="polite">{soldCount}/{items.length} sold · {filtered.length} {filtered.length === 1 ? "listing" : "listings"} shown · Prices are indicative</p></div></div>
    <div className={styles.savings} aria-live="polite">
      {filtered.length === 0 ? <p>No listings to total.</p> : <>
        <p>Showing {category === "All categories" ? "all categories" : category}{search.trim() ? " matching your search" : ""} · Available selling total: <strong>{money(sellingTotal)}</strong>{pricedItems.length < availableItems.length && ` (${pricedItems.length} of ${availableItems.length} available listings priced)`}</p>
        {comparableItems.length > 0 ? <p>Original / new reference: <del>{money(originalTotal)}</del> · Selling at: <strong>{money(comparableSellingTotal)}</strong> · Difference: {money(originalTotal - comparableSellingTotal)} <span>({comparableItems.length} of {availableItems.length} available listings have an original or new retail reference; quantities included)</span></p> : <p>No original or new retail references are available for these listings.</p>}
      </>}
    </div>
    <div className={styles.filters}><div className={styles.categories} role="group" aria-label="Filter by category">{["All categories", ...categories].map((name) => <button type="button" key={name} className={styles.pill} aria-pressed={category === name} onClick={() => setCategory(name)}>{name === "All categories" ? "All" : name}</button>)}</div><button type="button" className={styles.pill} onClick={() => setSort(sort === "default" ? "ascending" : sort === "ascending" ? "descending" : "default")}>Price: {sort === "ascending" ? "low to high ↑" : sort === "descending" ? "high to low ↓" : "default"}</button><label className={styles.search}><span className={styles.visuallyHidden}>Search the collection</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the collection…" /></label></div>
    <div className={styles.bookcase}>{filtered.length ? <ul className={styles.shelf}>{filtered.map((item) => <li className={styles.slot} key={item.slug}><Link href={`/yard-sale/${item.slug}/`} className={`${styles.book} ${item.availability === "sold" ? styles.soldBook : ""}`}><Photo item={item} /><div className={styles.badges}>{item.availability !== "sold" && <span className={styles.quantity}>Qty {item.quantity}</span>}{item.availability === "tentative" ? <span className={styles.status}>Availability to confirm</span> : null}</div><h3>{item.name}</h3><span className={styles.price}>{item.availability !== "sold" && referenceAmount(item) != null && <del className={styles.originalPrice}>{money(referenceAmount(item)!)}</del>}{item.availability !== "sold" && item.priceNote && <span className={styles.estimate}>Estimate · </span>}{price(item, asOf)}{item.availability !== "sold" && item.quantity > 1 ? " each" : ""}</span></Link></li>)}</ul> : <div className={styles.empty}>Nothing on this shelf matches. Try another search or category.</div>}</div>
    <p className={styles.note}>Prices are provisional. Crossed-out amounts show the original purchase price when known, otherwise a new retail reference; some links and estimates use comparable products. Photos are references unless otherwise noted.</p>
  </Shell></>;
}
