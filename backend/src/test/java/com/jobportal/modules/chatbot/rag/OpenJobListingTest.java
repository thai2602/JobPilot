package com.jobportal.modules.chatbot.rag;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.jobportal.modules.company.Company;
import com.jobportal.modules.job.Job;
import com.jobportal.modules.job.JobRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class OpenJobListingTest {

    private final JobRepository repository = mock(JobRepository.class);
    private final OpenJobListing listing = new OpenJobListing(repository,
            Clock.fixed(Instant.parse("2026-12-24T03:00:00Z"), ZoneOffset.UTC));

    @Test
    void listsOnlyMatchingJobsWithLinksAndSaysWhatIsMissing() {
        Job java = job("Lập trình IT", "lap-trinh-it", "Biết Java và SQL");
        java.setSalaryMin(new BigDecimal("10000000.00"));
        java.setSalaryMax(new BigDecimal("15500000.00"));
        Job web = job("Lập trình Frontend", "frontend", "JavaScript, ReactJS");
        when(repository.findOpenJobsForRecommendation(any(), any())).thenReturn(List.of(web, java));

        String result = listing.describe(List.of("java", "python"));

        assertThat(result)
                .contains("[Lập trình IT](/tim-viec/lap-trinh-it) | Công ty A | Bình Dương")
                .contains("Lương: 10 - 15.5 triệu VND", "Hạn nộp: 01/01/2027", "Có nhắc: java")
                .contains("KHÔNG có tin còn hạn nào nhắc tới: python.")
                .doesNotContain("Frontend");
    }

    @Test
    void saysSoWhenNothingMatches() {
        when(repository.findOpenJobsForRecommendation(any(), any())).thenReturn(List.of());

        assertThat(listing.describe(List.of("java"))).contains("KHÔNG có tin còn hạn nào nhắc tới: java.");
        assertThat(listing.describe(List.of())).contains("KHÔNG có tin còn hạn nào.");
    }

    private static Job job(String title, String slug, String requirements) {
        Company company = new Company();
        company.setName("Công ty A");
        Job job = new Job();
        job.setTitle(title);
        job.setSlug(slug);
        job.setRequirements(requirements);
        job.setCompany(company);
        job.setLocationCity("Bình Dương");
        job.setExpiredAt(LocalDateTime.of(2027, 1, 1, 0, 0));
        return job;
    }
}
