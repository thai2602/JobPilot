package com.jobportal.modules.chatbot.config;

import com.jobportal.modules.chatbot.rag.RagContext;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.store.memory.chat.ChatMemoryStore;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;

/**
 * Lịch sử chat trong RAM có giới hạn: bỏ hội thoại không được dùng quá {@code idleTimeout},
 * và bỏ hội thoại lâu không dùng nhất khi vượt {@code maxConversations}.
 */
public class BoundedChatMemoryStore implements ChatMemoryStore {

    private record Conversation(List<ChatMessage> messages, long lastUsed) {
    }

    private final int maxConversations;
    private final long idleTimeoutMs;
    private final Clock clock;
    /** Thứ tự truy cập: phần tử đầu luôn là hội thoại lâu không dùng nhất. */
    private final LinkedHashMap<Object, Conversation> conversations = new LinkedHashMap<>(16, 0.75f, true);

    public BoundedChatMemoryStore(int maxConversations, Duration idleTimeout, Clock clock) {
        this.maxConversations = maxConversations;
        this.idleTimeoutMs = idleTimeout.toMillis();
        this.clock = clock;
    }

    @Override
    public synchronized List<ChatMessage> getMessages(Object memoryId) {
        evictIdle();
        Conversation conversation = conversations.get(memoryId);
        if (conversation == null) {
            return new ArrayList<>();
        }
        conversations.put(memoryId, new Conversation(conversation.messages(), clock.millis()));
        return new ArrayList<>(conversation.messages());
    }

    @Override
    public synchronized void updateMessages(Object memoryId, List<ChatMessage> messages) {
        evictIdle();
        conversations.put(memoryId, new Conversation(RagContext.keepOnLatestOnly(messages), clock.millis()));
        Iterator<Object> eldest = conversations.keySet().iterator();
        while (conversations.size() > maxConversations) {
            eldest.next();
            eldest.remove();
        }
    }

    @Override
    public synchronized void deleteMessages(Object memoryId) {
        conversations.remove(memoryId);
    }

    private void evictIdle() {
        long oldestAllowed = clock.millis() - idleTimeoutMs;
        Iterator<Conversation> eldest = conversations.values().iterator();
        while (eldest.hasNext() && eldest.next().lastUsed() < oldestAllowed) {
            eldest.remove();
        }
    }
}
