package com.jobportal.modules.chatbot.rag;

import com.jobportal.modules.job.Job;
import com.jobportal.modules.job.JobRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Tra tin còn hạn thẳng từ bảng jobs rồi viết thành đoạn tài liệu cho model, kèm link.
 * Không dựa vào vector store (dễ lạc đề, có thể còn tin cũ) hay việc model tự gọi công cụ.
 */
@Component
public class OpenJobListing {

    private static final int CANDIDATES = 250;
    private static final int LIMIT = 5;
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final JobRepository jobRepository;
    private final Clock clock;

    @org.springframework.beans.factory.annotation.Autowired
    public OpenJobListing(JobRepository jobRepository) {
        this(jobRepository, Clock.systemDefaultZone());
    }

    OpenJobListing(JobRepository jobRepository, Clock clock) {
        this.jobRepository = jobRepository;
        this.clock = clock;
    }

    private record Match(Job job, List<String> terms) {
    }

    public String describe(List<String> terms) {
        LocalDateTime now = LocalDateTime.now(clock);
        List<Match> matches = jobRepository.findOpenJobsForRecommendation(now, PageRequest.of(0, CANDIDATES))
                .stream()
                .map(job -> new Match(job, JobRequest.mentioned(terms, searchableText(job))))
                .filter(match -> terms.isEmpty() || !match.terms().isEmpty())
                .sorted(Comparator.comparingInt((Match match) -> match.terms().size()).reversed())
                .toList();

        StringBuilder out = new StringBuilder("OPEN_JOBS (tra trực tiếp từ database ngày ")
                .append(DATE.format(now)).append(", chỉ gồm tin còn hạn)\n");
        if (terms.isEmpty()) {
            out.append("Người dùng chưa nêu công nghệ cụ thể; đây là các tin mới nhất.\n");
        } else {
            out.append("Người dùng quan tâm: ").append(String.join(", ", terms)).append(".\n");
        }
        matches.stream().limit(LIMIT).forEach(match -> out.append(line(match)).append('\n'));

        if (matches.size() > LIMIT) {
            out.append("Còn ").append(matches.size() - LIMIT).append(" tin khác tại trang /tim-viec.\n");
        }
        List<String> missing = new ArrayList<>(terms);
        matches.forEach(match -> missing.removeAll(match.terms()));
        if (!missing.isEmpty()) {
            out.append("KHÔNG có tin còn hạn nào nhắc tới: ").append(String.join(", ", missing)).append(".\n");
        } else if (matches.isEmpty()) {
            out.append("KHÔNG có tin còn hạn nào.\n");
        }
        return out.toString().strip();
    }

    private static String line(Match match) {
        Job job = match.job();
        StringBuilder line = new StringBuilder("- [")
                .append(job.getTitle().replace('[', '(').replace(']', ')'))
                .append("](/tim-viec/").append(job.getSlug()).append(')');
        if (job.getCompany() != null) line.append(" | ").append(job.getCompany().getName());
        if (job.getLocationCity() != null) line.append(" | ").append(job.getLocationCity());
        line.append(" | Lương: ").append(salary(job));
        if (job.getExpiredAt() != null) line.append(" | Hạn nộp: ").append(DATE.format(job.getExpiredAt()));
        if (!match.terms().isEmpty()) line.append(" | Có nhắc: ").append(String.join(", ", match.terms()));
        return line.toString();
    }

    private static String salary(Job job) {
        BigDecimal min = job.getSalaryMin();
        BigDecimal max = job.getSalaryMax();
        if (min == null && max == null) return "thoả thuận";
        boolean vnd = !"USD".equalsIgnoreCase(job.getCurrency());
        String unit = vnd ? " triệu VND" : " USD";
        if (min == null) return "đến " + amount(max, vnd) + unit;
        if (max == null) return "từ " + amount(min, vnd) + unit;
        String low = amount(min, vnd);
        String high = amount(max, vnd);
        return (low.equals(high) ? low : low + " - " + high) + unit;
    }

    private static String amount(BigDecimal value, boolean vnd) {
        BigDecimal shown = vnd ? value.divide(BigDecimal.valueOf(1_000_000), 1, RoundingMode.HALF_UP) : value;
        return shown.stripTrailingZeros().toPlainString();
    }

    private static String searchableText(Job job) {
        return String.join(" ",
                String.valueOf(job.getTitle()),
                String.valueOf(job.getRequirements()),
                String.valueOf(job.getDescription()));
    }
}
