package com.jobportal.modules.job;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SalaryInsightsServiceTest {

    @Test
    void convertsVndRangesToMonthlyMillions() {
        assertThat(SalaryInsightsService.monthlyMillions(new BigDecimal("15000000"), new BigDecimal("25000000"))).isEqualTo(20.0);
        assertThat(SalaryInsightsService.monthlyMillions(null, new BigDecimal("12000000"))).isEqualTo(12.0);
        // Một số tin ghi sẵn theo triệu
        assertThat(SalaryInsightsService.monthlyMillions(new BigDecimal("10"), new BigDecimal("14"))).isEqualTo(12.0);
    }

    @Test
    void dropsMissingAndImplausibleSalaries() {
        assertThat(SalaryInsightsService.monthlyMillions(null, null)).isNull();
        assertThat(SalaryInsightsService.monthlyMillions(BigDecimal.ZERO, BigDecimal.ZERO)).isNull();
        assertThat(SalaryInsightsService.monthlyMillions(new BigDecimal("800"), null)).isNull();
        assertThat(SalaryInsightsService.monthlyMillions(null, new BigDecimal("500000000"))).isNull();
    }

    @Test
    void summarizesWithMedianAndQuartiles() {
        SalaryInsightsResponse.Group group = SalaryInsightsService.summarize("NHAN_VIEN", List.of(30.0, 10.0, 20.0, 40.0, 50.0));

        assertThat(group.count()).isEqualTo(5);
        assertThat(group.median()).isEqualTo(30.0);
        assertThat(group.p25()).isEqualTo(20.0);
        assertThat(group.p75()).isEqualTo(40.0);
    }

    @Test
    void interpolatesPercentilesBetweenValues() {
        assertThat(SalaryInsightsService.percentile(List.of(10.0, 20.0), 0.5)).isEqualTo(15.0);
        assertThat(SalaryInsightsService.percentile(List.of(7.0), 0.75)).isEqualTo(7.0);
    }
}
