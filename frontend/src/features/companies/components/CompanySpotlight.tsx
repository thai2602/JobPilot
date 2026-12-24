import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import styles from "../CompaniesPage.module.css";
import type { CompanyItem } from "../companyMapping";

const ROTATE_MS = 5000;

const shorten = (text: string) => (text.length > 170 ? `${text.slice(0, 167).trimEnd()}...` : text);

/** Thẻ "nhà tuyển dụng nổi bật" tự chuyển giữa vài công ty đầu danh sách. */
export default function CompanySpotlight({ companies }: { companies: CompanyItem[] }) {
   const t = useTranslations("companies.spotlight");
   const [index, setIndex] = useState(0);
   const [paused, setPaused] = useState(false);

   useEffect(() => {
      if (paused || companies.length <= 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const interval = setInterval(() => setIndex((current) => (current + 1) % companies.length), ROTATE_MS);
      return () => clearInterval(interval);
   }, [paused, companies.length]);

   useEffect(() => {
      setIndex((current) => (companies.length ? current % companies.length : 0));
   }, [companies.length]);

   const company = companies.length ? companies[index % companies.length] : null;

   return (
      <article className={styles.spotlightCard} aria-label={t("label")}>
         {company && <img src={company.image} alt="" />}
         <div className={styles.spotlightOverlay} />
         <div className={styles.spotlightContent}>
            <span className={styles.spotlightLabel}>
               <ShieldCheck aria-hidden="true" /> {t("badge")}
            </span>
            <h2>{company?.name || t("loadingName")}</h2>
            <p>{company ? shorten(company.description) : t("loadingText")}</p>
            <div className={styles.bannerControls}>
               <div className={styles.bannerDots} aria-label={t("choose")}>
                  {companies.map((item, itemIndex) => (
                     <button
                        key={item.slug}
                        type="button"
                        onClick={() => setIndex(itemIndex)}
                        className={itemIndex === index ? styles.bannerDotActive : styles.bannerDot}
                        aria-label={t("view", { number: itemIndex + 1 })}
                        aria-current={itemIndex === index ? "true" : undefined}
                     />
                  ))}
               </div>
               <button
                  type="button"
                  className={styles.carouselToggle}
                  onClick={() => setPaused((current) => !current)}
                  aria-label={paused ? t("resume") : t("pause")}
               >
                  <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
               </button>
            </div>
         </div>
      </article>
   );
}
