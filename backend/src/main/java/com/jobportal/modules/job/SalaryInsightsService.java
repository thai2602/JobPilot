package com.jobportal.modules.job;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SalaryInsightsService {

    /** Ngoài khoảng này (triệu/tháng) coi là dữ liệu nhập sai, ví dụ "800 đồng" hay "500 triệu". */
    static final double MIN_MONTHLY_MILLIONS = 1;
    static final double MAX_MONTHLY_MILLIONS = 200;

    private static final List<String> LEVEL_ORDER = List.of(
            "THUC_TAP_SINH", "NHAN_VIEN", "TRUONG_NHOM", "QUAN_LY_GIAM_SAT",
            "TRUONG_PHO_PHONG", "TRUONG_CHI_NHANH", "PHO_GIAM_DOC", "GIAM_DOC");
    private static final int MIN_LEVEL_COUNT = 3;
    private static final int MIN_INDUSTRY_COUNT = 5;
    private static final int MAX_INDUSTRIES = 12;

    private final JobRepository jobRepository;

    public SalaryInsightsResponse getInsights() {
        List<Priced> priced = pricedJobs();
        List<SalaryInsightsResponse.Group> byLevel = groupBy(priced, row -> row.row().jobLevel(), MIN_LEVEL_COUNT).stream()
                .sorted(Comparator.comparingInt(group -> levelRank(group.key())))
                .toList();
        List<SalaryInsightsResponse.Group> byIndustry = groupBy(priced, row -> row.row().industry(), MIN_INDUSTRY_COUNT).stream()
                .sorted(Comparator.comparingInt(SalaryInsightsResponse.Group::count).reversed())
                .limit(MAX_INDUSTRIES)
                .toList();
        return new SalaryInsightsResponse(
                (int) jobRepository.countVisible(),
                priced.size(),
                priced.isEmpty() ? null : summarize("ALL", priced.stream().map(Priced::salary).toList()),
                byLevel,
                byIndustry);
    }

    /**
     * Tin có lương gần mức mong muốn (lệch tối đa 20%, ít nhất 3 triệu), tin còn hạn trước rồi tới tin gần mức nhất.
     */
    public List<JobResponse> jobsNearSalary(double targetMillions, int limit) {
        if (targetMillions <= 0) {
            return List.of();
        }
        double tolerance = Math.max(3, targetMillions * 0.2);
        LocalDateTime now = LocalDateTime.now();
        List<Long> ids = pricedJobs().stream()
                .filter(job -> Math.abs(job.salary() - targetMillions) <= tolerance)
                .sorted(Comparator
                        .comparing((Priced job) -> !isOpen(job.row(), now))
                        .thenComparingDouble(job -> Math.abs(job.salary() - targetMillions)))
                .limit(Math.max(1, Math.min(limit, 20)))
                .map(job -> job.row().id())
                .toList();
        Map<Long, Job> jobsById = jobRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Job::getId, Function.identity()));
        return ids.stream().map(jobsById::get).filter(Objects::nonNull).map(JobResponse::from).toList();
    }

    private List<Priced> pricedJobs() {
        return jobRepository.findVisibleSalaryRows().stream()
                .map(row -> {
                    Double salary = monthlyMillions(row.salaryMin(), row.salaryMax());
                    return salary == null ? null : new Priced(row, salary);
                })
                .filter(Objects::nonNull)
                .toList();
    }

    /** Điểm giữa khoảng lương, quy về triệu/tháng; null nếu không có hoặc bất thường. */
    static Double monthlyMillions(BigDecimal min, BigDecimal max) {
        List<Double> values = Stream.of(min, max)
                .filter(value -> value != null && value.signum() > 0)
                .map(value -> value.doubleValue() >= 100_000 ? value.doubleValue() / 1_000_000 : value.doubleValue())
                .toList();
        if (values.isEmpty()) {
            return null;
        }
        double midpoint = values.stream().mapToDouble(Double::doubleValue).average().orElseThrow();
        return midpoint >= MIN_MONTHLY_MILLIONS && midpoint <= MAX_MONTHLY_MILLIONS ? midpoint : null;
    }

    private static List<SalaryInsightsResponse.Group> groupBy(List<Priced> priced, Function<Priced, String> key, int minCount) {
        Map<String, List<Double>> groups = new LinkedHashMap<>();
        for (Priced job : priced) {
            String value = key.apply(job);
            if (value != null && !value.isBlank()) {
                groups.computeIfAbsent(value.trim(), ignored -> new ArrayList<>()).add(job.salary());
            }
        }
        return groups.entrySet().stream()
                .filter(entry -> entry.getValue().size() >= minCount)
                .map(entry -> summarize(entry.getKey(), entry.getValue()))
                .toList();
    }

    static SalaryInsightsResponse.Group summarize(String key, List<Double> salaries) {
        List<Double> sorted = salaries.stream().sorted().toList();
        return new SalaryInsightsResponse.Group(
                key,
                sorted.size(),
                round(percentile(sorted, 0.5)),
                round(percentile(sorted, 0.25)),
                round(percentile(sorted, 0.75)));
    }

    /** Phân vị nội suy tuyến tính trên danh sách đã sắp xếp. */
    static double percentile(List<Double> sorted, double fraction) {
        double position = fraction * (sorted.size() - 1);
        int lower = (int) Math.floor(position);
        int upper = (int) Math.ceil(position);
        return sorted.get(lower) + (sorted.get(upper) - sorted.get(lower)) * (position - lower);
    }

    private static double round(double value) {
        return Math.round(value * 10) / 10.0;
    }

    private static int levelRank(String level) {
        int index = LEVEL_ORDER.indexOf(level);
        return index < 0 ? LEVEL_ORDER.size() : index;
    }

    private static boolean isOpen(JobSalaryRow row, LocalDateTime now) {
        return "PUBLISHED".equalsIgnoreCase(row.status()) && (row.expiredAt() == null || row.expiredAt().isAfter(now));
    }

    private record Priced(JobSalaryRow row, double salary) {
    }
}
