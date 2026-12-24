import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Briefcase, MapPin, Users } from "lucide-react";
import styles from "../CompaniesPage.module.css";
import { fieldColors, fieldLabels, jobCountLabel, type CompanyItem } from "../companyMapping";

const defaultTone = { bg: "#f1f5f9", text: "#475569" };

export default function CompanyCard({ company, eager }: { company: CompanyItem; eager: boolean }) {
   const tone = fieldColors[company.field] ?? defaultTone;
   const t = useTranslations("companies.card");
   const companyText = useTranslations("companyData");
   // Tên lĩnh vực chỉ được việt hoá khi đang xem tiếng Việt
   const fieldLabel = useLocale() === "en" ? company.field : fieldLabels[company.field] ?? company.field;

   return (
      <Link href={`/cong-ty/${company.slug}`} className={styles.companyCard}>
         <article>
            <div className={styles.companyVisual}>
               <img
                  src={company.image}
                  alt={t("imageAlt", { name: company.name })}
                  loading={eager ? "eager" : "lazy"}
               />
               <div className={styles.companyVisualShade} />
               <span className={styles.fieldBadge} style={{ background: tone.bg, color: tone.text }}>
                  {fieldLabel}
               </span>
            </div>

            <div className={styles.companyBody}>
               <div className={styles.companyIdentity}>
                  <div className={styles.companyLogo}>
                     <img src={company.logo} alt={t("logoAlt", { name: company.name })} />
                  </div>
                  <div>
                     <div className={styles.companyNameRow}>
                        <h3>{company.name}</h3>
                     </div>
                     <p title={company.location}><MapPin aria-hidden="true" /> <span>{company.location}</span></p>
                  </div>
               </div>

               <p className={styles.companyDescription}>{company.description}</p>

               <div className={styles.companyMeta}>
                  <span><Users aria-hidden="true" /> {company.employees}</span>
                  <span><Briefcase aria-hidden="true" /> {jobCountLabel(company, companyText)}</span>
               </div>

               <div className={styles.benefitList} aria-label={t("benefits")}>
                  {company.benefits.slice(0, 2).map((benefit) => (
                     <span key={benefit}>{benefit}</span>
                  ))}
               </div>

               <footer className={styles.companyFooter}>
                  <span className={styles.openingCount} style={{ color: company.color, background: `${company.color}12` }}>
                     {company.openJobs > 0 ? t("openings", { count: company.openJobs }) : t("profile")}
                  </span>
                  <span className={styles.cardAction}>
                     {t("explore")} <ArrowUpRight aria-hidden="true" />
                  </span>
               </footer>
            </div>
         </article>
      </Link>
   );
}
