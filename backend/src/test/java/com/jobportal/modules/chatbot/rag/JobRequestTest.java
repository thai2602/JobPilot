package com.jobportal.modules.chatbot.rag;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class JobRequestTest {

    private static final List<String> HISTORY = List.of(
            "backend dev thì cần biết gì, ngôn ngữ chính của tôi là java và python",
            "gợi ý cho tôi 1 vài thông tin tuyển dụng",
            "tôi có thấy chỗ nào là java trong 3 tin mà bạn gửi đâu");

    @Test
    void followUpKeepsTheTechnologiesAskedEarlier() {
        assertThat(JobRequest.detect("gợi ý lại", HISTORY)).hasValue(List.of("java", "python"));
        assertThat(JobRequest.detect("còn python thì sao", HISTORY)).hasValue(List.of("python"));
        assertThat(JobRequest.detect("gợi ý cho tôi 1 vài thông tin tuyển dụng", HISTORY.subList(0, 1)))
                .hasValue(List.of("java", "python"));
    }

    @Test
    void complaintAboutTheListingsLooksThemUpAgain() {
        assertThat(JobRequest.detect("tôi có thấy chỗ nào là java trong tin mà bạn gửi đâu", HISTORY.subList(0, 2)))
                .hasValue(List.of("java"));
        assertThat(JobRequest.detect("cho tôi thêm thông tin về java core", HISTORY.subList(0, 2))).isEmpty();
    }

    @Test
    void ignoresQuestionsThatAreNotAskingForListings() {
        for (String question : List.of("backend dev thì cần biết gì", "nhà tuyển dụng đánh giá CV thế nào",
                "viết CV xin việc làm java ra sao", "phỏng vấn tuyển dụng cần chuẩn bị gì", "halo")) {
            assertThat(JobRequest.detect(question, List.of())).as(question).isEmpty();
        }
        assertThat(JobRequest.detect("gợi ý lại", List.of("viết lại phần kinh nghiệm trong CV"))).isEmpty();
    }

    @Test
    void understandsEnglishRequests() {
        assertThat(JobRequest.detect("any openings for me?", List.of("I want to move into DevOps")))
                .hasValue(List.of("devops"));
        assertThat(JobRequest.detect("Are there any React jobs open right now?", List.of()))
                .hasValue(List.of("react"));
        assertThat(JobRequest.detect("any openings for devops?", List.of("tìm việc java ở Đà Nẵng")))
                .hasValue(List.of("devops"));
        for (String question : List.of("Is changing jobs often a red flag?",
                "How do I answer interview questions about open positions?")) {
            assertThat(JobRequest.detect(question, List.of())).as(question).isEmpty();
        }
    }

    @Test
    void matchesTechnologiesAsWholeWords() {
        assertThat(JobRequest.mentioned(List.of("java"), "Thành thạo JavaScript/TypeScript")).isEmpty();
        assertThat(JobRequest.mentioned(List.of("java", "c#"), "Java, C# và .NET")).containsExactly("java", "c#");
        assertThat(JobRequest.detect("tìm việc lập trình viên backend", List.of())).hasValue(List.of("backend"));
    }
}
