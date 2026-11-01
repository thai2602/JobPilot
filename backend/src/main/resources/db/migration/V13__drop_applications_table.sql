-- Online job applications were removed: JobPilot has no recruiter role, so nothing
-- receives them. Crawled job postings stay as reference data for users and the AI advisor.
-- Dropping the table also removes its indexes and its foreign keys to users and jobs;
-- no other table references it. Existing application rows are deleted and cannot be
-- recovered, so take a database backup before applying this migration.

DROP TABLE IF EXISTS public.applications;
