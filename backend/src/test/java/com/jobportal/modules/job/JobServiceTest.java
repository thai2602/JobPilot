package com.jobportal.modules.job;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

/** Expired jobs stay visible on the board, flagged as expired so the UI can show them as reference only. */
class JobServiceTest {

    @Test
    void openJobIsNotExpired() {
        Job job = job(7L, "PUBLISHED", LocalDateTime.now().plusDays(3));

        assertThat(JobService.isOpen(job, LocalDateTime.now())).isTrue();
        assertThat(JobResponse.from(job).expired()).isFalse();
    }

    @Test
    void jobPastDeadlineIsExpired() {
        Job job = job(8L, "PUBLISHED", LocalDateTime.now().minusDays(1));

        assertThat(JobService.isOpen(job, LocalDateTime.now())).isFalse();
        assertThat(JobResponse.from(job).expired()).isTrue();
    }

    @Test
    void closedJobIsExpiredEvenWithoutDeadline() {
        Job job = job(9L, "CLOSED", null);

        assertThat(JobService.isOpen(job, LocalDateTime.now())).isFalse();
        assertThat(JobResponse.from(job).expired()).isTrue();
    }

    private static Job job(Long id, String status, LocalDateTime expiredAt) {
        Job job = new Job();
        job.setId(id);
        job.setStatus(status);
        job.setExpiredAt(expiredAt);
        return job;
    }
}
