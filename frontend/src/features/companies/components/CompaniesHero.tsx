import { ChevronRight, Search, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import styles from "../CompaniesPage.module.css";
import type { CompanyItem } from "../companyMapping";
import CompanySpotlight from "./CompanySpotlight";

type Props = {
   searchTerm: string;
   onSearchTermChange: (value: string) => void;
   onSearch: (query: string) => void;
   stats: { companies: number; hiring: number; fields: number };
   spotlight: CompanyItem[];
};

export default function CompaniesHero({ searchTerm, onSearchTermChange, onSearch, stats, spotlight }: Props) {
   const t = useTranslations("companies.hero");
   const text = useJobText();

   return (
      <section className={styles.hero} aria-labelledby="companies-hero-title">
         <div className={styles.heroGlowOne} />
         <div className={styles.heroGlowTwo} />
         <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
               <span className={styles.heroEyebrow}>
                  <Sparkles aria-hidden="true" />
                  {t("eyebrow")}
               </span>
               <h1 id="companies-hero-title" className={styles.heroTitle}>
                  {t.rich("title", { accent: (chunks) => <span>{chunks}</span> })}
               </h1>
               <p className={styles.heroDescription}>
                  {t("lead")}
               </p>

               <form
                  className={styles.heroSearch}
                  role="search"
                  onSubmit={(event) => {
                     event.preventDefault();
                     onSearch(searchTerm);
                  }}
               >
                  <Search aria-hidden="true" className={styles.searchIcon} />
                  <input
                     value={searchTerm}
                     onChange={(event) => onSearchTermChange(event.target.value)}
                     placeholder={t("placeholder")}
                     aria-label={t("searchLabel")}
                  />
                  {searchTerm && (
                     <button
                        type="button"
                        className={styles.clearSearch}
                        onClick={() => {
                           onSearchTermChange("");
                           onSearch("");
                        }}
                        aria-label={t("clear")}
                     >
                        <X aria-hidden="true" />
                     </button>
                  )}
                  <button type="submit" className={styles.searchSubmit}>
                     {t("submit")}
                     <ChevronRight aria-hidden="true" />
                  </button>
               </form>

               <div className={styles.heroStats} aria-label={t("stats")}>
                  <div>
                     <strong>{stats.companies ? text.number(stats.companies) : "—"}</strong>
                     <span>{t("statCompanies")}</span>
                  </div>
                  <div>
                     <strong>{stats.hiring || "—"}</strong>
                     <span>{t("statHiring")}</span>
                  </div>
                  <div>
                     <strong>{stats.fields || "—"}</strong>
                     <span>{t("statFields")}</span>
                  </div>
               </div>
            </div>

            <CompanySpotlight companies={spotlight} />
         </div>
      </section>
   );
}
