package com.jobportal.modules.chatbot.rag;

import dev.langchain4j.data.document.Metadata;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.rag.content.Content;
import dev.langchain4j.rag.content.retriever.ContentRetriever;
import dev.langchain4j.rag.query.Query;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Context-Aware Query Router.
 *
 * Phân tích nội dung câu hỏi và định tuyến sang đúng vector store:
 *
 * ┌─────────────────────────────┬─────────────────────────┐
 * │ Câu hỏi chứa HR signals │ → hrRetriever │
 * │ Câu hỏi chứa Job signals │ → active job retriever │
 * │ Câu hỏi lịch sử/xu hướng │ → historical retriever │
 * │ Câu hỏi tổng hợp / mơ hồ │ → merge store phù hợp │
 * └─────────────────────────────┴─────────────────────────┘
 */
@Slf4j
public class ContextAwareContentRetriever implements ContentRetriever {

    private final ContentRetriever hrRetriever;
    private final ContentRetriever jobRetriever;
    private final ContentRetriever historicalRetriever;
    /** Tra tin còn hạn theo công nghệ; null thì dùng vector store như câu hỏi khác. */
    private final Function<List<String>, String> openJobs;
    /** CV của người đang chat; null thì không có nguồn dữ liệu cá nhân. */
    private final Supplier<String> userProfile;
    private final int routeScoreMargin;
    private final int mergedMaxResults;

    /** Từ khóa liên quan đến đánh giá CV / tiêu chí HR */
    private static final Set<String> HR_SIGNALS = Set.of(
            "cv", "resume", "hồ sơ", "chấm điểm", "đánh giá cv", "nhận xét cv",
            "phân tích cv", "review cv", "cải thiện cv", "tối ưu cv", "audit cv",
            "trình bày cv", "thiết kế cv", "viết cv", "kinh nghiệm", "gạch đầu dòng",
            "ats", "applicant tracking", "tiêu chí", "khung chấm", "star", "xyz",
            "red flag", "điểm mạnh", "điểm yếu", "hồ sơ của tôi", "cv của tôi",
            "bộ hồ sơ", "hr", "nhà tuyển dụng đánh giá", "score", "bullet point",
            "action verb", "động từ hành động", "động từ mạnh", "quantif");

    /** Từ khóa liên quan đến thị trường việc làm / JD */
    private static final Set<String> JOB_SIGNALS = Set.of(
            "việc làm", "tìm việc", "job", "lương", "mức lương",
            "yêu cầu tuyển dụng", "mô tả công việc", "tuyển dụng",
            "vị trí tuyển", "cơ hội nghề nghiệp", "thị trường việc làm",
            "salary", "jd", "job description", "hiring", "recruitment",
            "kỹ năng cần có", "ngành it tuyển", "frontend developer tuyển");

    /** Từ khóa yêu cầu dữ liệu đã đóng/hết hạn hoặc phân tích xu hướng quá khứ. */
    private static final Set<String> HISTORICAL_SIGNALS = Set.of(
            "lịch sử", "historical", "đã đóng", "hết hạn", "quá khứ", "trước đây",
            "dữ liệu cũ", "năm trước", "xu hướng", "thống kê", "biến động",
            "phân tích thị trường", "nhu cầu tuyển dụng", "thị trường việc làm");

    public ContextAwareContentRetriever(ContentRetriever hrRetriever,
                                        ContentRetriever jobRetriever,
                                        int routeScoreMargin,
                                        int mergedMaxResults) {
        this(hrRetriever, jobRetriever, query -> List.of(), routeScoreMargin, mergedMaxResults);
    }

    public ContextAwareContentRetriever(ContentRetriever hrRetriever,
                                        ContentRetriever jobRetriever,
                                        ContentRetriever historicalRetriever,
                                        int routeScoreMargin,
                                        int mergedMaxResults) {
        this(hrRetriever, jobRetriever, historicalRetriever, null, null, routeScoreMargin, mergedMaxResults);
    }

    public ContextAwareContentRetriever(ContentRetriever hrRetriever,
                                        ContentRetriever jobRetriever,
                                        ContentRetriever historicalRetriever,
                                        Function<List<String>, String> openJobs,
                                        Supplier<String> userProfile,
                                        int routeScoreMargin,
                                        int mergedMaxResults) {
        this.openJobs = openJobs;
        this.userProfile = userProfile;
        this.hrRetriever = hrRetriever;
        this.jobRetriever = jobRetriever;
        this.historicalRetriever = historicalRetriever;
        this.routeScoreMargin = Math.max(0, routeScoreMargin);
        this.mergedMaxResults = Math.max(1, mergedMaxResults);
    }

    @Override
    public List<Content> retrieve(Query query) {
        return retrieveWithTrace(query).contents();
    }

    /** Truy xuất kèm trace để endpoint eval và log có thể giải thích quyết định routing. */
    public RetrievalResult retrieveWithTrace(Query query) {
        String originalText = query.text();
        String cleanText = cleanQueryText(originalText);
        Query cleanQuery = Query.from(cleanText);

        // Routing phải dựa trên câu hỏi đã làm sạch, tránh để JSON CV dài làm lệch điểm tín hiệu.
        String text = cleanText.toLowerCase(Locale.ROOT);
        int hrScore = signalScore(text, HR_SIGNALS);
        int jobScore = signalScore(text, JOB_SIGNALS);
        int historicalScore = signalScore(text, HISTORICAL_SIGNALS);
        List<String> previous = previousQuestions(query);
        // Tin nhắn đã kèm sẵn CV (JSON từ trình soạn CV) thì không cần đọc thêm.
        PersonalQuestion.Kind personal = userProfile == null || originalText.indexOf('{') >= 0
                ? PersonalQuestion.Kind.NONE : PersonalQuestion.detect(cleanText, previous);
        List<Content> profile = personal == PersonalQuestion.Kind.FACTS || personal == PersonalQuestion.Kind.ADVICE
                ? loadUserProfile() : List.of();

        // Xin tin tuyển dụng thì tra thẳng database: đúng công nghệ, còn hạn, có link.
        if (openJobs != null && historicalScore == 0 && !SmallTalk.matches(cleanText)) {
            Optional<List<String>> terms = JobRequest.detect(cleanText, previous);
            if (terms.isPresent()) {
                List<Content> listing = lookUpOpenJobs(terms.get());
                if (!listing.isEmpty()) {
                    List<Content> contents = concat(profile, listing);
                    RetrievalTrace trace = new RetrievalTrace(Route.OPEN_JOBS, hrScore, jobScore, historicalScore,
                            0, listing.size(), 0, 0, contents.size(), false);
                    log.info("[RAG Retrieval] route=OPEN_JOBS, terms={}", terms.get());
                    return new RetrievalResult(contents, trace);
                }
            }
        }

        if (personal == PersonalQuestion.Kind.FACTS || personal == PersonalQuestion.Kind.SOURCE) {
            Route route = personal == PersonalQuestion.Kind.FACTS ? Route.USER_PROFILE : Route.NONE;
            RetrievalTrace trace = new RetrievalTrace(route, hrScore, jobScore, historicalScore,
                    0, 0, 0, 0, profile.size(), false);
            log.info("[RAG Retrieval] route={}, câu hỏi về người dùng hoặc về nguồn câu trả lời", route);
            return new RetrievalResult(profile, trace);
        }

        // Câu chào, cảm ơn... không cần tài liệu; đính vào chỉ làm model trả lời lạc đề.
        Route route = SmallTalk.matches(cleanText) ? Route.NONE : chooseRoute(hrScore, jobScore, historicalScore);

        List<Content> hrResults = usesHr(route) ? safeRetrieve(hrRetriever, cleanQuery) : List.of();
        List<Content> jobResults = usesJob(route)
                ? safeRetrieve(jobRetriever, cleanQuery).stream()
                .filter(content -> !isClosed(content))
                .map(ContextAwareContentRetriever::withLink)
                .toList()
                : List.of();
        List<Content> historicalResults = usesHistorical(route)
                ? safeRetrieve(historicalRetriever, cleanQuery) : List.of();

        int candidateCount = hrResults.size() + jobResults.size() + historicalResults.size();
        List<Content> deduplicated = mergeBalanced(List.of(hrResults, jobResults, historicalResults));
        int duplicatesRemoved = Math.max(0, candidateCount - deduplicated.size());
        List<Content> retrieved = new ArrayList<>(deduplicated.subList(
                0, Math.min(mergedMaxResults, deduplicated.size())));

        // DYNAMIC METADATA FILTERING FOR JAVA QUERIES
        boolean isJavaQuery = text.contains("java");
        boolean metadataFiltered = false;
        if (isJavaQuery) {
            List<Content> javaFiltered = retrieved.stream()
                    .filter(content -> {
                        if (content.textSegment() == null || content.textSegment().metadata() == null) {
                            return false;
                        }
                        String sourceType = content.textSegment().metadata().getString("source_type");
                        // Job documents already matched Java through hybrid retrieval. The
                        // legacy topic filter only applies to HR knowledge chunks.
                        if ("database_job".equals(sourceType) || "historical_job".equals(sourceType)) {
                            return true;
                        }
                        String topic = content.textSegment().metadata().getString("topic");
                        return "java".equals(topic) || "technical_skills".equals(topic);
                    })
                    .toList();

            if (!javaFiltered.isEmpty() && javaFiltered.size() < retrieved.size()) {
                log.debug("[RAG Router] Java dynamic metadata filtering kept {}/{} chunks.",
                        javaFiltered.size(), retrieved.size());
                retrieved = javaFiltered;
                metadataFiltered = true;
            }
        }

        // CV đặt cuối, sau tài liệu chung, để không bị chìm giữa nhiều đoạn dài
        retrieved = concat(retrieved, profile);
        RetrievalTrace trace = new RetrievalTrace(
                route, hrScore, jobScore, historicalScore,
                hrResults.size(), jobResults.size(), historicalResults.size(),
                duplicatesRemoved, retrieved.size(), metadataFiltered);
        log.info("[RAG Retrieval] route={}, scores(hr/job/history)={}/{}/{}, results(hr/job/history/final)={}/{}/{}/{}, deduplicated={}, metadataFiltered={}, query=\"{}\"",
                route, hrScore, jobScore, historicalScore,
                hrResults.size(), jobResults.size(), historicalResults.size(), retrieved.size(),
                duplicatesRemoved, metadataFiltered, truncate(cleanText));
        return new RetrievalResult(List.copyOf(retrieved), trace);
    }

    /** Lỗi đọc CV vẫn phải báo cho model, nếu không nó sẽ tự đoán về người dùng. */
    private List<Content> loadUserProfile() {
        String text;
        try {
            text = userProfile.get();
        } catch (RuntimeException exception) {
            log.warn("[RAG Retrieval] không đọc được CV của người dùng", exception);
            text = "USER_PROFILE: the user's CV could not be read right now. Say so; do not guess.";
        }
        Metadata metadata = new Metadata();
        metadata.put("source_type", "user_profile");
        metadata.put("source_id", "current-user");
        return List.of(Content.from(TextSegment.from(text, metadata)));
    }

    private static List<Content> concat(List<Content> first, List<Content> second) {
        List<Content> all = new ArrayList<>(first);
        all.addAll(second);
        return List.copyOf(all);
    }

    private List<Content> lookUpOpenJobs(List<String> terms) {
        try {
            Metadata metadata = new Metadata();
            metadata.put("source_type", "database_job");
            metadata.put("source_id", "open-jobs");
            return List.of(Content.from(TextSegment.from(openJobs.apply(terms), metadata)));
        } catch (RuntimeException exception) {
            log.warn("[RAG Retrieval] không tra được tin đang tuyển, dùng vector store", exception);
            return List.of();
        }
    }

    /** Các câu người dùng đã hỏi trước câu này, đã bỏ phần tài liệu đính kèm. */
    private List<String> previousQuestions(Query query) {
        if (query.metadata() == null || query.metadata().chatMemory() == null) {
            return List.of();
        }
        return query.metadata().chatMemory().stream()
                .filter(UserMessage.class::isInstance)
                .map(message -> cleanQueryText(RagContext.question((UserMessage) message)))
                .filter(text -> !text.isBlank())
                .toList();
    }

    /** Vector store tin đang tuyển có thể chưa được đồng bộ lại: bỏ tin đã đóng hoặc quá hạn. */
    private static boolean isClosed(Content content) {
        if (content.textSegment() == null || content.textSegment().metadata() == null) {
            return false;
        }
        String status = content.textSegment().metadata().getString("status");
        if (status != null && !status.isBlank() && !"PUBLISHED".equals(status)) {
            return true;
        }
        String deadline = content.textSegment().metadata().getString("expired_at");
        if (deadline == null || deadline.length() < 10) {
            return false;
        }
        try {
            return LocalDate.parse(deadline.substring(0, 10)).isBefore(LocalDate.now());
        } catch (DateTimeParseException exception) {
            return false;
        }
    }

    /** Đưa link thật vào tài liệu để model không phải tự đoán đường dẫn của tin. */
    private static Content withLink(Content content) {
        TextSegment segment = content.textSegment();
        String slug = segment.metadata().getString("slug");
        if (slug == null || slug.isBlank()) {
            return content;
        }
        return Content.from(TextSegment.from(segment.text() + "\nLink: /tim-viec/" + slug, segment.metadata()));
    }

    private Route chooseRoute(int hrScore, int jobScore, int historicalScore) {
        if (historicalScore > 0) {
            if (hrScore > 0 && jobScore == 0) {
                return Route.HR_HISTORICAL;
            }
            if (jobScore > 0 || hrScore > 0) {
                return Route.JOB_HISTORY;
            }
            return Route.HISTORICAL;
        }
        if (hrScore == 0 && jobScore == 0) {
            return Route.BOTH;
        }
        if (hrScore >= jobScore + routeScoreMargin && hrScore > jobScore) {
            return Route.HR;
        }
        if (jobScore >= hrScore + routeScoreMargin && jobScore > hrScore) {
            return Route.JOB;
        }
        return Route.BOTH;
    }

    private boolean usesHr(Route route) {
        return route == Route.HR || route == Route.BOTH || route == Route.HR_HISTORICAL;
    }

    private boolean usesJob(Route route) {
        return route == Route.JOB || route == Route.BOTH || route == Route.JOB_HISTORY;
    }

    private boolean usesHistorical(Route route) {
        return route == Route.HISTORICAL || route == Route.JOB_HISTORY || route == Route.HR_HISTORICAL;
    }

    private int signalScore(String text, Set<String> signals) {
        int score = 0;
        for (String signal : signals) {
            if (text.contains(signal)) {
                score += signal.indexOf(' ') >= 0 ? 2 : 1;
            }
        }
        return score;
    }

    private List<Content> safeRetrieve(ContentRetriever retriever, Query query) {
        List<Content> contents = retriever.retrieve(query);
        return contents == null ? List.of() : contents;
    }

    /** Round-robin giúp kết quả BOTH không bị HR chiếm hết trước khi áp dụng limit. */
    private List<Content> mergeBalanced(List<List<Content>> resultGroups) {
        int totalSize = resultGroups.stream().mapToInt(List::size).sum();
        List<Content> interleaved = new ArrayList<>(totalSize);
        int size = resultGroups.stream().mapToInt(List::size).max().orElse(0);
        for (int index = 0; index < size; index++) {
            for (List<Content> group : resultGroups) {
                if (index < group.size()) {
                    interleaved.add(group.get(index));
                }
            }
        }
        return deduplicate(interleaved);
    }

    private List<Content> deduplicate(List<Content> contents) {
        Map<String, Content> unique = new LinkedHashMap<>();
        for (Content content : contents) {
            if (content != null) {
                unique.putIfAbsent(contentKey(content), content);
            }
        }
        return new ArrayList<>(unique.values());
    }

    private String contentKey(Content content) {
        if (content.textSegment() == null) {
            return "content:" + content.hashCode();
        }
        String sourceType = null;
        String sourceId = null;
        if (content.textSegment().metadata() != null) {
            sourceType = content.textSegment().metadata().getString("source_type");
            sourceId = content.textSegment().metadata().getString("source_id");
        }
        if (sourceId != null && !sourceId.isBlank()) {
            return "source:" + String.valueOf(sourceType) + ':' + sourceId;
        }
        String rawText = content.textSegment().text();
        if (rawText == null) {
            return "segment:" + content.hashCode();
        }
        String normalizedText = rawText
                .strip()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
        return "text:" + normalizedText;
    }

    /**
     * Dọn dẹp câu truy vấn: Loại bỏ các khối JSON CV khổng lồ trước khi đem đi tìm
     * kiếm Vector.
     * Chỉ giữ lại phần chỉ thị (instruction) của người dùng nhằm đảm bảo Vector
     * Match chính xác.
     */
    private String cleanQueryText(String text) {
        if (text == null)
            return "";

        // Loại bỏ block JSON nếu có (tìm từ dấu { đầu tiên đến } cuối cùng)
        int firstBrace = text.indexOf('{');
        int lastBrace = text.lastIndexOf('}');

        if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
            String prefix = text.substring(0, firstBrace).trim();
            String suffix = text.substring(lastBrace + 1).trim();

            // Loại bỏ các từ mang tính kỹ thuật/chuyển tiếp
            prefix = prefix.replaceAll("(?i)dữ liệu sau\\s*\\(json\\):?", "");
            prefix = prefix.replaceAll("(?i)dựa trên\\s*$", "");

            String combined = (prefix + " " + suffix).trim();
            if (!combined.isEmpty()) {
                return combined;
            }
        }

        // Nếu không có JSON, nhưng chuỗi quá dài -> lấy 250 ký tự đầu và cuối
        if (text.length() > 600) {
            return text.substring(0, 250) + " " + text.substring(text.length() - 250);
        }

        return text;
    }

    private String truncate(String text) {
        return text.length() > 90 ? text.substring(0, 90) + "…" : text;
    }

    public enum Route {
        NONE,
        OPEN_JOBS,
        USER_PROFILE,
        HR,
        JOB,
        HISTORICAL,
        BOTH,
        JOB_HISTORY,
        HR_HISTORICAL
    }

    public record RetrievalTrace(
            Route route,
            int hrSignalScore,
            int jobSignalScore,
            int historicalSignalScore,
            int hrResults,
            int jobResults,
            int historicalResults,
            int duplicatesRemoved,
            int returnedResults,
            boolean metadataFiltered) {
    }

    public record RetrievalResult(List<Content> contents, RetrievalTrace trace) {
    }
}
