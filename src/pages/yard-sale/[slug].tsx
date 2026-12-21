import type { GetStaticPaths, GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import items from "../../data/yard-sale.json";
import { Photo, Shell, price, money, saleAmount, referenceAmount, priceCalculation, purchaseAge, useAvailabilityToday, availabilityLabel, type Item } from "../../components/yard-sale/SaleUI";
import styles from "../../components/yard-sale/Shelf.module.css";
export const getStaticPaths: GetStaticPaths = () => ({ paths: items.map((item) => ({ params: { slug: item.slug } })), fallback: false });
export const getStaticProps: GetStaticProps<{ item: Item; asOf: string }> = ({ params }) => { const item = items.find((entry) => entry.slug === params?.slug); return item ? { props: { item, asOf: new Date().toISOString().slice(0, 10) } } : { notFound: true }; };
function ContactButton() {
  const [fallbackUrl, setFallbackUrl] = useState("");
  async function contact() {
    const text = `I am interested to buy ${window.location.origin}${window.location.pathname}`;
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
export default function SaleItem({ item, asOf }: { item: Item; asOf: string }) { const calculation = priceCalculation(item, asOf); const today = useAvailabilityToday(asOf); const [imageFailed, setImageFailed] = useState(false); return <><Head><title>{item.name} | Moving sale</title><meta name="robots" content="noindex, nofollow" /></Head><Shell>
  <Link href="/yard-sale/" className={styles.back}>← Back to the catalogue</Link>
  <article className={styles.paper}><div className={styles.imagePage}><div className={styles.pageTop}>THE MOVING SALE <span>ITEM DETAILS</span></div><div className={styles.imageStage}><div className={styles.detailPhoto}><Photo key={item.slug} item={item} large onImageError={() => setImageFailed(true)} /></div></div><p className={styles.imageCaption}>{item.imageUrl && !imageFailed ? (item.slug === "used-car" ? "Edited photo · number plate obscured" : "Reference photo · not the actual item") : "Illustration · product photo to follow"}</p><span className={styles.pageNumber}>01</span></div><div className={styles.detailPage}><p className={styles.eyebrow}>From the catalogue</p><h1>{item.name}</h1><p>{item.description}</p>{item.availability !== "sold" && <p><span className={styles.quantity}>Quantity: {item.quantity}</span> <span className={styles.detailAvailability}>{availabilityLabel(item, today)}</span>{purchaseAge(item.purchasedAt, today) && <span className={styles.detailAvailability}> · {purchaseAge(item.purchasedAt, today)}</span>}</p>}
  {item.availability === "sold" ? <p><span className={styles.quantity}>SOLD</span></p> : <><div className={styles.asking}><span>Asking price</span><strong>{price(item, asOf)}{item.quantity > 1 ? " each" : ""}</strong><small>Price is provisional</small></div><details className={styles.priceDetails}><summary>Price details</summary><dl className={styles.priceBreakdown}>
    <div><dt>Bought for</dt><dd>{item.purchasePrice != null ? money(item.purchasePrice) : "To be confirmed"}</dd></div>
    {item.purchasePrice == null && item.retailPrice != null && <div><dt>New retail reference</dt><dd>{money(item.retailPrice)}{item.source && <> (<a href={item.source}>source</a>)</>}</dd></div>}
    <div><dt>Purchase date</dt><dd>{purchaseAge(item.purchasedAt, today) ?? "Not yet confirmed"}</dd></div>
    {calculation && <>
      <div><dt>Friends &amp; family discount (40%)</dt><dd>{money(calculation.base)} − {money(calculation.discount)} = {money(calculation.afterDiscount)}</dd></div>
      <div><dt>Depreciation {item.purchasedAt ? `(${calculation.depreciationPercent}%, ${calculation.years} ${calculation.years === 1 ? "year" : "years"}${item.purchasedAt.length < 10 ? ", approximate" : ""})` : "(age not yet known)"}</dt><dd>{item.purchasedAt ? `${money(calculation.afterDiscount)} − ${money(calculation.depreciation)} = ${money(calculation.total)}` : "To be calculated when purchase date is known"}</dd></div>
    </>}

    {referenceAmount(item) != null && saleAmount(item, asOf) != null && <div><dt>Difference {item.purchasePrice != null ? "from purchase" : "from new retail"}</dt><dd>{money(referenceAmount(item)!)} − {price(item, asOf)} = {money(referenceAmount(item)! - saleAmount(item, asOf)!)}{item.quantity > 1 ? " each" : ""}</dd></div>}
  </dl>{calculation && <p className={styles.small}>Price calculated on <time dateTime={asOf}>{asOf}</time>; it may change.</p>}{item.priceNote && <p className={styles.small}>{item.priceNote}{item.source && <> (<a href={item.source}>price reference</a>)</>}</p>}</details>
  {item.productUrl && <p><a href={item.productUrl}>View product reference ↗</a>{item.referenceNote && <span className={styles.small} style={{ display: "block" }}>{item.referenceNote}</span>}</p>}
  <ContactButton /></>}<span className={styles.pageNumber}>02</span></div></article>
</Shell></>; }
