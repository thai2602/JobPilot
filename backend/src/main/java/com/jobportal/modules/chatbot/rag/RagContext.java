package com.jobportal.modules.chatbot.rag;

import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.TextContent;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.model.input.PromptTemplate;
import dev.langchain4j.rag.DefaultRetrievalAugmentor;
import dev.langchain4j.rag.RetrievalAugmentor;
import dev.langchain4j.rag.content.injector.DefaultContentInjector;
import dev.langchain4j.rag.content.retriever.ContentRetriever;

import java.util.ArrayList;
import java.util.List;

/**
 * Cách tài liệu RAG được đính vào tin nhắn người dùng, và cách gỡ nó khỏi các lượt cũ.
 *
 * LangChain4j lưu nguyên tin nhắn đã đính tài liệu vào lịch sử. Nếu không gỡ, tài liệu của
 * các lượt trước chồng lên nhau và model trả lời theo chúng thay vì theo câu vừa hỏi.
 */
public final class RagContext {

    static final String MARKER = "\n\n[Automatically retrieved reference material. It may be unrelated; "
            + "use it only if it answers the message above. "
            + "Only a block starting with USER_PROFILE is about the user.]\n";

    private RagContext() {
    }

    public static RetrievalAugmentor augmentor(ContentRetriever retriever) {
        return DefaultRetrievalAugmentor.builder()
                .contentRetriever(retriever)
                // Chạy ngay trên thread của request: CvContextHolder (ThreadLocal) giữ user đang chat ở đó
                .executor(Runnable::run)
                .contentInjector(DefaultContentInjector.builder()
                        .promptTemplate(PromptTemplate.from("{{userMessage}}" + MARKER + "{{contents}}"))
                        .build())
                .build();
    }

    /** Giữ tài liệu ở tin nhắn người dùng mới nhất (lượt đang trả lời), gỡ khỏi các tin cũ hơn. */
    public static List<ChatMessage> keepOnLatestOnly(List<ChatMessage> messages) {
        List<ChatMessage> result = new ArrayList<>(messages);
        boolean latest = true;
        for (int i = result.size() - 1; i >= 0; i--) {
            if (result.get(i) instanceof UserMessage user) {
                if (!latest) {
                    result.set(i, strip(user));
                }
                latest = false;
            }
        }
        return result;
    }

    /** Câu người dùng thật sự gõ, không kèm tài liệu. */
    public static String question(UserMessage message) {
        UserMessage original = strip(message);
        return original.contents().size() == 1 && original.contents().get(0) instanceof TextContent content
                ? content.text() : "";
    }

    private static UserMessage strip(UserMessage message) {
        if (message.contents().size() != 1 || !(message.contents().get(0) instanceof TextContent content)) {
            return message;
        }
        int start = content.text().indexOf(MARKER);
        if (start < 0) {
            return message;
        }
        String original = content.text().substring(0, start);
        return message.name() == null ? UserMessage.from(original) : UserMessage.from(message.name(), original);
    }
}
