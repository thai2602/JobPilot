'use client';

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useJobText, type JobText } from "../../i18n/useJobText";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { Building2, MapPin, Users, Wallet, Briefcase, ArrowUpRight, Check } from "lucide-react";
import { fallbackCompanyImage, fallbackCompanyLogo } from "./companyAssets";
import { isOpenPosition } from "./companyMapping";
import { ApiError } from "../../services/httpClient";
import { cleanApiText, splitApiText, toParagraphs } from "../../utils/content";
import { companiesApi, type ApiCompany } from "../../services/companiesApi";

type CompanyPosition = {
   id?: number;
   slug?: string;
   title: string;
   salary: string;
   workingHours: string;
   description: string;
   skills: string[];
};

type CompanyItem = {
   id?: number;
   name: string;
   tagline: string;
   logo: any;
   heroImage: any;
   employees: string;
   location: string;
   openPositionsCount: number;
   field: string;
   benefits: string[];
   overview: string[];
   skills: string[];
   openPositions: CompanyPosition[];
};

const OVERVIEW_PREVIEW_COUNT = 3;

const uniqueValues = (values: string[], limit = 8): string[] =>
   Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).slice(0, limit);

type CompanyDetailText = ReturnType<typeof useTranslations<"companyDetail">>;
type CompanyDataText = ReturnType<typeof useTranslations<"companyData">>;

/** Chuyển dữ liệu API thành nội dung hiển thị theo ngôn ngữ đang chọn. */
const toCompanyView = (apiItem: ApiCompany, t: CompanyDetailText, companyText: CompanyDataText, text: JobText): CompanyItem => {
   const openApiPositions = (apiItem.positions ?? []).filter(isOpenPosition);
   const mappedPositions = openApiPositions.map((pos) => ({
      id: pos.id,
      slug: pos.slug,
      title: pos.title,
      salary: text.salary(pos.salaryMin, pos.salaryMax),
      workingHours: text.optionalJobType(pos.jobType) || t("unknownType"),
      description: cleanApiText(pos.description) || t("noJobDescription"),
      skills: uniqueValues([
         text.jobLevel(pos.jobLevel),
         text.experience(pos.experienceYears, t("unknownExperience")),
         ...cleanApiText(pos.requirements)
            .split(/[,;|]/)
            .map((skill) => skill.trim())
            .filter((skill) => skill.length > 1 && skill.length <= 42),
      ], 5),
   }));

   const companyBenefits = splitApiText(apiItem.benefits, 8);
   const positionBenefits = uniqueValues(
      openApiPositions.flatMap((position) => splitApiText(position.benefits, 5)),
      8,
   );
   const benefits = companyBenefits.length
      ? companyBenefits
      : positionBenefits.length
         ? positionBenefits
         : [t("noBenefits")];
   const positionSkills = uniqueValues(mappedPositions.flatMap((position) => position.skills), 8);
   const location = cleanApiText(openApiPositions[0]?.locationAddress)
      || cleanApiText(openApiPositions[0]?.locationCity)
      || cleanApiText(apiItem.headquarters)
      || companyText("notProvided");
   const industry = cleanApiText(apiItem.industry)
      || cleanApiText(openApiPositions.find((position) => position.industry)?.industry)
      || companyText("notProvided");
   const description = cleanApiText(apiItem.description);
   const recruitingTitles = mappedPositions
      .slice(0, 2)
      .map((position) => position.title)
      .join(t("and"));
   const openCount = mappedPositions.length;
   const recruitmentSummary = !openCount
      ? t("summaryNone", { name: apiItem.name })
      : recruitingTitles
         ? t("summaryOpenTitles", { name: apiItem.name, count: openCount, titles: recruitingTitles })
         : t("summaryOpen", { name: apiItem.name, count: openCount });
   const overview = description
      || t("noOverview", { summary: recruitmentSummary });

   return {
      id: apiItem.id,
      name: apiItem.name,
      tagline: description || recruitmentSummary,
      logo: apiItem.logoUrl || fallbackCompanyLogo(apiItem.name),
      heroImage: fallbackCompanyImage(apiItem.name),
      employees: apiItem.size ? text.companySize(apiItem.size) : companyText("notProvided"),
      location: text.city(location),
      openPositionsCount: mappedPositions.length,
      field: industry,
      benefits,
      overview: toParagraphs(overview),
      skills: positionSkills.length ? positionSkills : [t("noSkills")],
      openPositions: mappedPositions,
   };
};

export default function CompanyDetailPage() {
   const router = useRouter();
   const params = useParams();
   const companySlug = (params?.companySlug as string) || "";
   const t = useTranslations("companyDetail");
   const companyText = useTranslations("companyData");
   const text = useJobText();
   const [apiCompany, setApiCompany] = useState<ApiCompany | null>(null);
   const company = useMemo(
      () => apiCompany && toCompanyView(apiCompany, t, companyText, text),
      [apiCompany, t, companyText, text],
   );
   const [isLoading, setIsLoading] = useState(true);
   // null: không lỗi; chuỗi rỗng: lỗi không kèm thông báo từ máy chủ
   const [failure, setFailure] = useState<string | null>(null);
   const loadError = failure === null ? null : failure || t("loadFailedDetail");
   const [reloadKey, setReloadKey] = useState(0);
   const [failedLogoSrc, setFailedLogoSrc] = useState("");
   const [failedHeroSrc, setFailedHeroSrc] = useState("");
   const [showFullOverview, setShowFullOverview] = useState(false);

   useEffect(() => {
      if (company) document.title = `${company.name} | JobPilot`;
   }, [company]);

   useEffect(() => {
      if (!companySlug) {
         setIsLoading(false);
         return;
      }
      companiesApi.getBySlug(companySlug)
         .then(setApiCompany)
         .catch((err) => {
            console.error("Không tải được thông tin công ty:", err);
            setApiCompany(null);
            // 404 là "không tìm thấy"; lỗi khác (mạng, server) thì cho thử lại
            if (!(err instanceof ApiError && err.status === 404)) {
               setFailure(err instanceof Error ? err.message : "");
            }
         })
         .finally(() => {
            setIsLoading(false);
         });
   }, [companySlug, reloadKey]);

   if (isLoading) {
      return (
         <div className="flex min-h-[400px] items-center justify-center">
            <p className="text-sm font-semibold text-slate-500">{t("loading")}</p>
         </div>
      );
   }

   if (!company && loadError) {
      return (
         <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
            <h2 className="text-xl font-bold text-slate-800">{t("loadFailed")}</h2>
            <p role="alert" className="text-sm text-slate-500">{loadError}</p>
            <button
               type="button"
               onClick={() => {
                  setIsLoading(true);
                  setFailure(null);
                  setReloadKey((key) => key + 1);
               }}
               className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800"
            >
               {t("retry")}
            </button>
         </div>
      );
   }

   if (!company) {
      return (
         <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
            <h2 className="text-xl font-bold text-slate-800">{t("notFoundTitle")}</h2>
            <p className="text-sm text-slate-500">{t("notFound")}</p>
            <Link
               href="/cong-ty"
               className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800"
            >
               {t("back")}
            </Link>
         </div>
      );
   }

   const logoSrc = typeof company.logo === "string" ? company.logo : company.logo?.src || "";
   const heroSrc = typeof company.heroImage === "string" ? company.heroImage : company.heroImage?.src || "";
   const showLogo = Boolean(logoSrc && logoSrc !== failedLogoSrc);
   const showHero = Boolean(heroSrc && heroSrc !== failedHeroSrc);

   return (
      <div className="space-y-8" style={{ fontFamily: 'var(--font-body)' }}>
         {/* Hero Banner */}
         <div className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
            <div className="relative h-52 w-full overflow-hidden bg-gradient-to-br from-emerald-100 via-slate-100 to-cyan-100 md:h-72">
               {showHero && (
                  <img
                     src={heroSrc}
                     alt=""
                     aria-hidden="true"
                     onError={() => setFailedHeroSrc(heroSrc)}
                     className="h-full w-full object-cover"
                  />
               )}
               <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-slate-900/5 to-white/10" />
            </div>

            <div className="relative px-6 pb-8 md:px-8">
               <div className="-mt-12 mb-6 grid gap-4 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-5 md:-mt-16 md:grid-cols-[128px_minmax(0,1fr)]">
                  <div className="h-24 w-24 shrink-0 rounded-2xl border-2 border-white bg-white p-2 shadow-xl md:h-32 md:w-32">
                     <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-700">
                        <Building2 className="h-9 w-9 md:h-11 md:w-11" aria-hidden="true" />
                        {showLogo && (
                           <img
                              src={logoSrc}
                              alt=""
                              aria-hidden="true"
                              onError={() => setFailedLogoSrc(logoSrc)}
                              className="absolute inset-0 h-full w-full bg-white object-contain"
                           />
                        )}
                     </div>
                  </div>

                  <div className="min-w-0 space-y-1 sm:pt-14 md:pt-[72px]">
                     <h1 className="break-words text-2xl font-black text-slate-900 md:text-3xl" style={{ fontFamily: 'var(--font-heading)' }}>
                        {company.name}
                     </h1>
                     <p className="line-clamp-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">{company.tagline}</p>
                  </div>
               </div>

               <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div className="space-y-1">
                     <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("size")}</p>
                     <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-700" /> {company.employees}
                     </p>
                  </div>
                  <div className="space-y-1">
                     <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("location")}</p>
                     <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-emerald-700" /> {company.location}
                     </p>
                  </div>
                  <div className="space-y-1">
                     <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("industry")}</p>
                     <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-emerald-700" /> {company.field}
                     </p>
                  </div>
               </div>
            </div>
         </div>

         {/* Content Grid */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main column */}
            <div className="lg:col-span-2 space-y-8">
               {/* Overview */}
               <div className="rounded-[24px] border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-4">
                  <h2 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3">{t("overview")}</h2>
                  <div id="company-overview" className="space-y-3 text-sm text-slate-700 leading-7 max-w-[68ch]">
                     {(showFullOverview ? company.overview : company.overview.slice(0, OVERVIEW_PREVIEW_COUNT)).map((para, i) => (
                        <p key={i}>{para}</p>
                     ))}
                  </div>
                  {company.overview.length > OVERVIEW_PREVIEW_COUNT && (
                     <button
                        type="button"
                        onClick={() => setShowFullOverview((open) => !open)}
                        aria-expanded={showFullOverview}
                        aria-controls="company-overview"
                        className="-my-1 py-2 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                     >
                        {showFullOverview ? t("collapse") : t("expand")}
                     </button>
                  )}
               </div>

               {/* Open Positions List */}
               <div className="rounded-[24px] border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                     <h2 className="text-lg font-black text-slate-900">{t("openPositions", { count: company.openPositions.length })}</h2>
                  </div>

                  <div className="space-y-4">
                     {company.openPositions.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4 text-center">{t("noPositions")}</p>
                     ) : (
                        company.openPositions.map((pos, idx) => (
                           <div key={idx} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-3 hover:border-emerald-200 transition-colors">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                 <h3 className="font-extrabold text-slate-900 text-base">{pos.title}</h3>
                                 <span className="text-sm font-black text-emerald-700">{pos.salary}</span>
                              </div>
                              <p className="text-xs text-slate-600 font-medium line-clamp-2">{pos.description}</p>
                              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                 <div className="flex flex-wrap gap-1.5">
                                    {pos.skills.map((s, si) => (
                                       <span key={si} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 border border-slate-200">
                                          {s}
                                       </span>
                                    ))}
                                 </div>
                                 <Link
                                    href={pos.slug ? `/tim-viec/${encodeURIComponent(pos.slug)}` : `/tim-viec?search=${encodeURIComponent(pos.title)}`}
                                    className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 hover:text-emerald-800"
                                 >
                                    {t("details")} <ArrowUpRight className="w-3.5 h-3.5" />
                                 </Link>
                              </div>
                           </div>
                        ))
                     )}
                  </div>
               </div>
            </div>

            {/* Sidebar column */}
            <div className="space-y-6">
               {/* Benefits */}
               <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">{t("benefits")}</h3>
                  <ul className="space-y-2.5">
                     {company.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs font-semibold text-slate-700">
                           <span className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-700 grid place-items-center shrink-0 mt-0.5">✓</span>
                           {benefit}
                        </li>
                      ))}
                  </ul>
               </div>

               {/* Tech / Skills tags */}
               <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">{t("skills")}</h3>
                  <div className="flex flex-wrap gap-2">
                     {company.skills.map((skill, i) => (
                        <span key={i} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                           {skill}
                        </span>
                     ))}
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
