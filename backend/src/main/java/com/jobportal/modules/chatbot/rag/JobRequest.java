package com.jobportal.modules.chatbot.rag;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Nhận ra người dùng đang xin tin tuyển dụng và họ quan tâm công nghệ nào,
 * kể cả khi câu vừa gõ chỉ là "gợi ý lại" và phải hiểu theo các câu trước.
 */
public final class JobRequest {

    /** Số câu hỏi trước đó được xét lại. */
    private static final int LOOK_BACK = 6;
    private static final int FOLLOW_UP_MAX_WORDS = 6;

    /** Đã nói thẳng là muốn xem việc. */
    private static final List<String> STRONG = List.of(
            "tin tuyển", "tìm việc", "gợi ý việc", "gợi ý công việc", "việc làm nào", "công việc phù hợp",
            "việc phù hợp", "đang tuyển", "vị trí tuyển",
            // Tiếng Anh: tránh "jobs" đứng một mình ("changing jobs often" không phải xin tin)
            "any openings", "job openings", "any jobs", "jobs open",
            "find me a job", "find me jobs", "openings for me", "who is hiring", "who's hiring", "latest jobs");
    /** Chỉ tính là xin việc khi câu không nói về CV hay phỏng vấn. */
    private static final List<String> WEAK = List.of("tuyển dụng", "việc làm", "job", "open positions", "vacancies");
    private static final List<String> OTHER_TOPICS = List.of("cv", "resume", "hồ sơ", "phỏng vấn", "interview");
    private static final List<String> FOLLOW_UP = List.of(
            "gợi ý lại", "gợi ý thêm", "tìm lại", "lọc lại", "tin khác", "việc khác", "còn tin", "còn việc",
            "còn nữa", "còn không", "thêm đi", "xem thêm", "khác đi", "thì sao");

    private static final List<String> LISTING_REFERENCES =
            List.of("tin", "link", "việc nào", "công ty nào", "vị trí nào");
    /** Có chữ "tin" nhưng không phải tin tuyển dụng. */
    private static final List<String> NOT_LISTINGS =
            List.of("thông tin", "tin nhắn", "tự tin", "tin học", "tin tưởng", "tin cậy");

    private static final Map<String, Pattern> TECHNOLOGIES = new LinkedHashMap<>();
    private static final Map<String, Pattern> ROLES = new LinkedHashMap<>();

    static {
        tech("java"); tech("python"); tech("javascript"); tech("typescript");
        tech("react", "reactjs"); tech("angular"); tech("vue", "vuejs"); tech("node.js", "nodejs", "node");
        tech(".net", "dotnet", "asp.net"); tech("c#"); tech("c++"); tech("php"); tech("golang");
        tech("ruby"); tech("kotlin"); tech("swift"); tech("flutter"); tech("android"); tech("ios");
        tech("sql"); tech("docker"); tech("kubernetes"); tech("aws"); tech("azure");
        tech("spring"); tech("django"); tech("laravel");
        role("backend", "back-end", "back end"); role("frontend", "front-end", "front end");
        role("fullstack", "full-stack", "full stack"); role("tester", "kiểm thử", "qa", "qc");
        role("devops"); role("phân tích dữ liệu", "data analyst"); role("tech lead");
    }

    private JobRequest() {
    }

    /**
     * @param question câu vừa gõ
     * @param previous các câu người dùng đã hỏi, cũ trước mới sau
     * @return công nghệ/vị trí cần lọc (có thể rỗng) nếu đây là lời xin tin tuyển dụng
     */
    public static Optional<List<String>> detect(String question, List<String> previous) {
        String text = normalize(question);
        List<String> recent = previous.subList(Math.max(0, previous.size() - LOOK_BACK), previous.size())
                .stream().map(JobRequest::normalize).toList();

        boolean asks = asksForListings(text)
                || ((isFollowUp(text) || refersToListings(text))
                && recent.stream().anyMatch(JobRequest::asksForListings));
        if (!asks) {
            return Optional.empty();
        }
        List<String> terms = find(TECHNOLOGIES, List.of(text));
        // Vị trí nêu ngay trong câu này phải thắng công nghệ của câu cũ ("devops" sau khi hỏi Java)
        if (terms.isEmpty()) terms = find(ROLES, List.of(text));
        if (terms.isEmpty()) terms = find(TECHNOLOGIES, recent);
        if (terms.isEmpty()) terms = find(ROLES, recent);
        return Optional.of(terms);
    }

    /** Công nghệ/vị trí trong {@code terms} mà đoạn văn có nhắc tới, khớp nguyên từ. */
    public static List<String> mentioned(List<String> terms, String text) {
        String normalized = normalize(text);
        return terms.stream()
                .filter(term -> {
                    Pattern pattern = TECHNOLOGIES.getOrDefault(term, ROLES.get(term));
                    return pattern != null && pattern.matcher(normalized).find();
                })
                .toList();
    }

    private static boolean asksForListings(String text) {
        String cleaned = text.replace("nhà tuyển dụng", " ");
        if (STRONG.stream().anyMatch(cleaned::contains)) return true;
        return WEAK.stream().anyMatch(phrase -> hasWord(cleaned, phrase))
                && OTHER_TOPICS.stream().noneMatch(topic -> hasWord(cleaned, topic));
    }

    /** Nói về chính các tin vừa gửi: "chỗ nào là java trong tin bạn gửi". */
    private static boolean refersToListings(String text) {
        String cleaned = text;
        for (String phrase : NOT_LISTINGS) {
            cleaned = cleaned.replace(phrase, " ");
        }
        String words = cleaned;
        return LISTING_REFERENCES.stream().anyMatch(phrase -> hasWord(words, phrase))
                && OTHER_TOPICS.stream().noneMatch(topic -> hasWord(words, topic));
    }

    private static boolean isFollowUp(String text) {
        return text.split("\\s+").length <= FOLLOW_UP_MAX_WORDS
                && FOLLOW_UP.stream().anyMatch(text::contains)
                && OTHER_TOPICS.stream().noneMatch(topic -> hasWord(text, topic));
    }

    private static List<String> find(Map<String, Pattern> dictionary, List<String> texts) {
        Set<String> found = new LinkedHashSet<>();
        dictionary.forEach((term, pattern) -> {
            if (texts.stream().anyMatch(text -> pattern.matcher(text).find())) found.add(term);
        });
        return new ArrayList<>(found);
    }

    private static boolean hasWord(String text, String word) {
        return wholeWord(List.of(word)).matcher(text).find();
    }

    private static void tech(String name, String... aliases) {
        add(TECHNOLOGIES, name, aliases);
    }

    private static void role(String name, String... aliases) {
        add(ROLES, name, aliases);
    }

    private static void add(Map<String, Pattern> dictionary, String name, String... aliases) {
        List<String> words = new ArrayList<>(List.of(aliases));
        words.add(name);
        dictionary.put(name, wholeWord(words));
    }

    /** Khớp nguyên từ: "java" không khớp "javascript". */
    private static Pattern wholeWord(List<String> words) {
        String alternatives = String.join("|", words.stream().map(word -> Pattern.quote(normalize(word))).toList());
        return Pattern.compile("(?<![\\p{L}\\p{N}+#])(?:" + alternatives + ")(?![\\p{L}\\p{N}+#])");
    }

    private static String normalize(String text) {
        return text == null ? "" : Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT).strip();
    }
}
