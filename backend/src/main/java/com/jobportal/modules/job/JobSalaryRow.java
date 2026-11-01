package com.jobportal.modules.job;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Dữ liệu tối thiểu của một tin có công khai lương, dùng cho thống kê lương. */
public record JobSalaryRow(
        Long id,
        BigDecimal salaryMin,
        BigDecimal salaryMax,
        String jobLevel,
        String industry,
        String status,
        LocalDateTime expiredAt) {
}
