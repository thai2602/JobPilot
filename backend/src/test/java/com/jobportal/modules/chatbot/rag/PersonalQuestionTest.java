package com.jobportal.modules.chatbot.rag;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import com.jobportal.modules.chatbot.rag.PersonalQuestion.Kind;

class PersonalQuestionTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "bạn biết kỹ năng lập trình tôi đang có là những gì ko", "Tôi có kỹ năng gì?",
            "kỹ năng của tôi", "tôi biết những ngôn ngữ lập trình nào", "bạn biết gì về tôi",
            "m có thông tin gì về t không", "tôi là ai", "mình có bao nhiêu năm kinh nghiệm không",
            "tôi có biết Kubernetes không", "mình từng dùng Docker chưa", "toi co biet java ko",
            "toi co ky nang gi", "ky nang cua toi la gi", "CV của tôi có những gì"})
    void asksForTheirOwnData(String question) {
        assertThat(PersonalQuestion.detect(question, List.of())).isEqualTo(Kind.FACTS);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "đánh giá CV của tôi", "kỹ năng của tôi có phù hợp với vị trí backend không",
            "tôi có kinh nghiệm Java thì nên học gì tiếp"})
    void asksForAdviceBasedOnTheirData(String question) {
        assertThat(PersonalQuestion.detect(question, List.of())).isEqualTo(Kind.ADVICE);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "backend cần kỹ năng gì", "tôi cần có kỹ năng gì để làm backend", "kỹ năng tối ưu CV là gì",
            "cách viết kinh nghiệm trong CV", "tôi nên học gì để làm backend",
            "em làm CV mà không có gì để viết thì sao", "lương java bao nhiêu", "gợi ý tin tuyển dụng java", "halo", ""})
    void otherQuestionsAreNotPersonal(String question) {
        assertThat(PersonalQuestion.detect(question, List.of())).isEqualTo(Kind.NONE);
    }

    @Test
    void askingForTheSourceFollowsThePreviousQuestion() {
        List<String> personal = List.of("tôi có kỹ năng gì");
        assertThat(PersonalQuestion.detect("tại sao m biết", personal)).isEqualTo(Kind.FACTS);
        assertThat(PersonalQuestion.detect("sao bạn biết vậy?", personal)).isEqualTo(Kind.FACTS);
        assertThat(PersonalQuestion.detect("bạn lấy thông tin đó ở đâu",
                List.of("tôi có kỹ năng gì", "tại sao m biết"))).isEqualTo(Kind.FACTS);
        assertThat(PersonalQuestion.detect("bạn lấy thông tin đó từ đâu",
                List.of("backend cần kỹ năng gì"))).isEqualTo(Kind.SOURCE);
        assertThat(PersonalQuestion.detect("tại sao nhà tuyển dụng biết CV có sẵn mẫu", personal))
                .isEqualTo(Kind.NONE);
    }
}
