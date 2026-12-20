import type { GetStaticPaths, GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import items from "../../data/yard-sale.json";
import { Photo, Shell, price, money, saleAmount, referenceAmount, priceCalculation, usedFor, type Item } from "../../components/yard-sale/SaleUI";
import styles from "../../components/yard-sale/Shelf.module.css";
export const getStaticPaths: GetStaticPaths = () => ({ paths: items.map((item) => ({ params: { slug: item.slug } })), fallback: false });
export const getStaticProps: GetStaticProps<{ item: Item; asOf: string }> = ({ params }) => { const item = items.find((entry) => entry.slug === params?.slug); return item ? { props: { item, asOf: new Date().toISOString().slice(0, 10) } } : { notFound: true }; };
function ContactButton() {
  const [fallbackUrl, setFallbackUrl] = useState("");
  async function contact() {
    const text = `I am interested to buy ${window.location.href}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (!navigator.share) {
      window.location.assign(whatsappUrl);
      return;
    }
    try {
      await navigator.share({ text });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setFallbackUrl(whatsappUrl);
    }
  }
  return <div className={styles.contact}><button type="button" className={styles.contactButton} onClick={contact}>Contact</button><p className={styles.small}>Choose WhatsApp or another app to share your interest with me.</p>{fallbackUrl && <p className={styles.small}>Couldn’t open the share sheet. <a href={fallbackUrl}>Continue in WhatsApp</a></p>}</div>;
}
export default function SaleItem({ item, asOf }: { item: Item; asOf: string }) { const calculation = priceCalculation(item, asOf); return <><Head><title>{item.name} | Moving sale</title><meta name="robots" content="noindex, nofollow" /></Head><Shell>
  <Link href="/yard-sale/" className={styles.back}>← Back to the shelf</Link>
  <article className={styles.paper}><div className={styles.imagePage}><div className={styles.pageTop}>THE MOVING SALE <span>THE COLLECTION</span></div><div className={styles.imageStage}><div className={styles.detailPhoto}><Photo item={item} large /></div></div><p className={styles.imageCaption}>{item.slug === "used-car" ? "Edited photo · number plate obscured" : item.imageUrl ? "Reference photo · not the actual item" : "Illustration · product photo to follow"}</p><span className={styles.pageNumber}>01</span></div><div className={styles.detailPage}><p className={styles.eyebrow}>A note from the collection</p><h1>{item.name}</h1><p>{item.description}</p>{item.availability !== "sold" && <p><span className={styles.quantity}>Quantity: {item.quantity}</span></p>}
  {item.availability === "sold" ? <p><span className={styles.quantity}>SOLD</span></p> : <><div className={styles.rule}><dl className={styles.priceBreakdown}>
    <div><dt>Bought for</dt><dd>{item.purchasePrice != null ? money(item.purchasePrice) : "To be confirmed"}</dd></div>
    {item.purchasePrice == null && item.retailPrice != null && <div><dt>New retail reference</dt><dd>{money(item.retailPrice)}{item.source && <> (<a href={item.source}>source</a>)</>}</dd></div>}
    <div><dt>Used for</dt><dd>{usedFor(item.purchasedAt, asOf)}</dd></div>
    {calculation && <>
      <div><dt>Friends &amp; family discount (40%)</dt><dd>{money(calculation.base)} − {money(calculation.discount)} = {money(calculation.afterDiscount)}</dd></div>
      <div><dt>Depreciation {item.purchasedAt ? `(${calculation.depreciationPercent}%, ${calculation.years} ${calculation.years === 1 ? "year" : "years"}${item.purchasedAt.length === 4 ? ", approximate" : ""})` : "(age not yet known)"}</dt><dd>{item.purchasedAt ? `${money(calculation.afterDiscount)} − ${money(calculation.depreciation)} = ${money(calculation.total)}` : "To be calculated when purchase date is known"}</dd></div>
    </>}
    {item.askingPrice != null && <div><dt>Pricing</dt><dd>Individually estimated</dd></div>}
    <div><dt>{item.availability === "sold" ? "Sale price" : "Selling at"}</dt><dd><strong>{price(item, asOf)}{item.quantity > 1 ? " each" : ""}</strong></dd></div>
    {referenceAmount(item) != null && saleAmount(item, asOf) != null && <div><dt>Difference {item.purchasePrice != null ? "from purchase" : "from new retail"}</dt><dd>{money(referenceAmount(item)!)} − {price(item, asOf)} = {money(referenceAmount(item)! - saleAmount(item, asOf)!)}{item.quantity > 1 ? " each" : ""}</dd></div>}
  </dl>{item.priceNote && <p className={styles.small}>{item.priceNote}{item.source && <> (<a href={item.source}>price reference</a>)</>}</p>}</div>
  {item.productUrl && <p><a href={item.productUrl}>View product reference ↗</a>{item.referenceNote && <span className={styles.small} style={{ display: "block" }}>{item.referenceNote}</span>}</p>}
  <ContactButton /></>}<span className={styles.pageNumber}>02</span></div></article>
</Shell></>; }
