package com.jobportal.modules.chatbot.rag;

import static org.assertj.core.api.Assertions.assertThat;

import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.rag.content.Content;
import dev.langchain4j.rag.query.Metadata;
import java.util.List;
import org.junit.jupiter.api.Test;

class RagContextTest {

    @Test
    void onlyTheLatestQuestionKeepsItsReferenceMaterial() {
        UserMessage first = augment("cách viết CV", "ATS rules");
        UserMessage second = augment("lương Java", "Java job");
        AiMessage answer = AiMessage.from("trả lời");

        List<ChatMessage> kept = RagContext.keepOnLatestOnly(List.of(first, answer, second));

        assertThat(kept).containsExactly(UserMessage.from("cách viết CV"), answer, second);
        assertThat(second.singleText()).startsWith("lương Java").contains("Java job");
    }

    @Test
    void leavesTheMessageAloneWhenNothingWasRetrieved() {
        UserMessage message = UserMessage.from("halo");
        UserMessage augmented = RagContext.augmentor(query -> List.of())
                .augment(message, Metadata.from(message, "id", List.of()));

        assertThat(augmented.singleText()).isEqualTo("halo");
    }

    private static UserMessage augment(String question, String reference) {
        UserMessage message = UserMessage.from(question);
        return RagContext.augmentor(query -> List.of(Content.from(TextSegment.from(reference))))
                .augment(message, Metadata.from(message, "id", List.of()));
    }
}
