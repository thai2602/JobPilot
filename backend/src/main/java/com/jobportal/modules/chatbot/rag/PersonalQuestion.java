package com.jobportal.modules.chatbot.rag;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Nhận ra câu hỏi về chính người dùng ("tôi đang có kỹ năng gì", "CV của tôi").
 *
 * Những câu này phải trả lời bằng CV của họ. Tài liệu hướng dẫn và tin tuyển dụng gần nghĩa
 * chỉ khiến model gán nhầm yêu cầu tuyển dụng thành kỹ năng của người dùng.
 */
public final class PersonalQuestion {

    public enum Kind {
        /** Không hỏi về bản thân. */
        NONE,
        /** Chỉ hỏi lại dữ liệu của mình: CV là nguồn duy nhất, không đính tài liệu khác. */
        FACTS,
        /** Xin tư vấn dựa trên dữ liệu của mình: cần CV và cả tài liệu chuyên môn. */
        ADVICE,
        /** Hỏi chatbot lấy câu trả lời vừa rồi ở đâu, không liên quan CV. */
        SOURCE
    }

    private static final String ME = "(?:tôi|mình|tớ|tui|em|t)";
    private static final String FACT = "(?:kỹ năng|kĩ năng|kinh nghiệm|ngôn ngữ|công nghệ|framework|học vấn|bằng cấp"
            + "|chứng chỉ|trình độ|chuyên ngành|chuyên môn|dự án|điểm mạnh|điểm yếu|thế mạnh|thông tin|dữ liệu)";
    private static final String HAVE = ME + " (?:hiện |đang |đã )*(?:có|biết|học|làm|dùng|giỏi|thạo)"
            + "(?! thể| nên| cần| phải)";
    private static final String ASK = "(?:gì|nào|mấy|bao nhiêu|không|ko|k|chưa|ra sao)";

    private static final List<Pattern> ABOUT_ME = patterns(
            // "kỹ năng lập trình của tôi", "thông tin về tôi"
            FACT + "(?: [^ ]+){0,3} (?:của|về) " + ME,
            // "kỹ năng lập trình tôi đang có là những gì"
            FACT + "(?: [^ ]+){0,3} " + HAVE,
            // "tôi biết những ngôn ngữ nào"
            HAVE + "(?: [^ ]+){0,3} " + FACT + "(?: [^ ]+){0,4} " + ASK,
            // "tôi có biết Kubernetes không", "tôi từng dùng Docker chưa"
            ME + " (?:hiện |đang |đã |có |từng )*(?:biết|học|làm|dùng|giỏi|thạo|rành)(?: [^ ]+){1,5} " + ASK + "$",
            "biết (?:[^ ]+ ){0,2}về " + ME,
            ME + " là ai",
            ME + " tên (?:là )?gì",
            "tên (?:của )?" + ME + " là gì",
            "(?:cv|resume|hồ sơ) (?:của )?" + ME);

    private static final Pattern ADVICE = pattern("(?:nên|cần|phải|thiếu|thì|cách|viết|sửa|cải thiện|tối ưu|bổ sung"
            + "|đánh giá|nhận xét|chấm|phân tích|review|audit|tư vấn|gợi ý|phù hợp|so sánh|so với|đủ|ứng tuyển"
            + "|làm sao|làm thế nào|thế nào|học gì|lương|phỏng vấn)");

    private static final List<Pattern> SOURCE = patterns(
            "(?:tại sao|vì sao|sao)(?: lại)?(?: [^ ]+){0,2} biết(?: (?:vậy|thế|được|điều đó|hay vậy))*",
            "(?:[^ ]+ ){0,2}(?:lấy|biết|có)(?: [^ ]+){0,4} (?:từ đâu|ở đâu)(?: (?:ra|vậy|thế))*",
            "(?:[^ ]+ ){0,2}(?:nguồn|thông tin|dữ liệu)(?: [^ ]+){0,3} (?:từ đâu|ở đâu)(?: (?:ra|vậy|thế))*");

    private PersonalQuestion() {
    }

    /**
     * @param question câu vừa gõ
     * @param previous các câu người dùng đã hỏi, cũ trước mới sau
     */
    public static Kind detect(String question, List<String> previous) {
        String text = normalize(question);
        Kind kind = aboutMe(text);
        if (kind != Kind.NONE || SOURCE.stream().noneMatch(pattern -> matchesWhole(pattern, text))) {
            return kind;
        }
        // "tại sao m biết": hỏi tiếp về câu trước, nên cần đúng dữ liệu của câu trước.
        for (int i = previous.size() - 1; i >= 0; i--) {
            String earlier = normalize(previous.get(i));
            if (SOURCE.stream().noneMatch(pattern -> matchesWhole(pattern, earlier))) {
                return aboutMe(earlier) == Kind.NONE ? Kind.SOURCE : Kind.FACTS;
            }
        }
        return Kind.SOURCE;
    }

    private static Kind aboutMe(String text) {
        if (ABOUT_ME.stream().noneMatch(pattern -> matches(pattern, text))) {
            return Kind.NONE;
        }
        return matches(ADVICE, text) ? Kind.ADVICE : Kind.FACTS;
    }

    private static boolean matches(Pattern pattern, String text) {
        return forTyping(pattern, text).matcher(text).find();
    }

    private static boolean matchesWhole(Pattern pattern, String text) {
        return forTyping(pattern, text).matcher(text).matches();
    }

    /** Người gõ không dấu ("ky nang cua toi") được so với mẫu đã bỏ dấu. */
    private static Pattern forTyping(Pattern pattern, String text) {
        return text.chars().allMatch(character -> character < 128)
                ? Pattern.compile(withoutAccents(pattern.pattern())) : pattern;
    }

    private static List<Pattern> patterns(String... expressions) {
        return List.of(expressions).stream().map(PersonalQuestion::pattern).toList();
    }

    private static Pattern pattern(String expression) {
        return Pattern.compile("(?<![^ ])(?:" + expression + ")(?![^ ])");
    }

    private static String withoutAccents(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").replace('đ', 'd');
    }

    /** Chữ thường, bỏ dấu câu, mỗi từ cách nhau đúng một dấu cách. */
    private static String normalize(String text) {
        return text == null ? "" : Normalizer.normalize(text, Normalizer.Form.NFC)
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}+#.]+|\\.(?=\\s|$)", " ")
                .strip();
    }
}
