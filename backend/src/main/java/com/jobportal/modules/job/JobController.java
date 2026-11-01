package com.jobportal.modules.job;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class JobController {

    private final JobService jobService;
    private final SalaryInsightsService salaryInsightsService;

    @GetMapping
    public List<JobResponse> getAllJobs(
            @RequestParam(defaultValue = "0") int offset,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String jobType,
            @RequestParam(required = false) String jobLevel,
            @RequestParam(defaultValue = "true") boolean includeExpired) {
        return jobService.searchJobs(offset, limit, search, location, jobType, jobLevel, includeExpired);
    }

    /** Thống kê lương theo cấp bậc và ngành, tính trên toàn bộ tin có công khai lương. */
    @GetMapping("/salary-insights")
    public SalaryInsightsResponse getSalaryInsights() {
        return salaryInsightsService.getInsights();
    }

    /** Tin có mức lương gần mức mong muốn (triệu/tháng). */
    @GetMapping("/salary-insights/jobs")
    public List<JobResponse> getJobsNearSalary(
            @RequestParam double target,
            @RequestParam(defaultValue = "6") int limit) {
        return salaryInsightsService.jobsNearSalary(target, limit);
    }

    @GetMapping("/{id}")
    public JobResponse getJobById(@PathVariable Long id) {
        return jobService.getJob(id);
    }

    @GetMapping("/slug/{slug}")
    public JobResponse getJobBySlug(@PathVariable String slug) {
        return jobService.getJobBySlug(slug);
    }
}
