'use client';

import { useEffect, useState } from "react";
import { readAuthUser } from "../../utils/auth";
import CareerArticles from "../jobs/components/CareerArticles";
import FeaturedCompanies from "./components/FeaturedCompanies";
import HomeHero, { HomeSearch } from "./components/HomeHero";
import { HomeTools, HowItWorks, SignUpCta } from "./components/HomeInfoSections";
import HomeJobs from "./components/HomeJobs";
import RecruitmentCharts from "./components/RecruitmentCharts";
import WhyJobPilot from "./components/WhyJobPilot";
import { useHomeData } from "./useHomeData";

export default function HomePage() {
   const data = useHomeData();
   // Đọc sau khi mount để HTML phía server và client khớp nhau
   const [loggedIn, setLoggedIn] = useState(true);
   useEffect(() => setLoggedIn(Boolean(readAuthUser())), []);

   return (
      <div className="space-y-14 pb-16">
         <HomeHero insights={data.insights} />
         <WhyJobPilot insights={data.insights} totalCompanies={data.totalCompanies} />
         <RecruitmentCharts
            status={data.chartsStatus}
            trend={data.recruitmentTrend}
            distribution={data.jobDistribution}
            salaryByPosition={data.salaryByPosition}
         />
         <HomeJobs status={data.jobsStatus} jobs={data.jobs} personalized={data.personalized} />
         <FeaturedCompanies status={data.companiesStatus} companies={data.companies} total={data.totalCompanies} />
         <HomeTools />
         <HowItWorks />
         <CareerArticles />
         {!loggedIn && <SignUpCta />}
         <HomeSearch insights={data.insights} />
      </div>
   );
}
