package com.jobportal.modules.chatbot.config;

import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.UserMessage;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class BoundedChatMemoryStoreTest {

    private static final List<ChatMessage> HELLO = List.of(UserMessage.from("hello"));

    private final MutableClock clock = new MutableClock();
    private final BoundedChatMemoryStore store = new BoundedChatMemoryStore(2, Duration.ofHours(1), clock);

    @Test
    void dropsTheLeastRecentlyUsedConversationWhenFull() {
        store.updateMessages("a", HELLO);
        store.updateMessages("b", HELLO);
        store.getMessages("a");
        store.updateMessages("c", HELLO);

        assertEquals(1, store.getMessages("a").size());
        assertEquals(0, store.getMessages("b").size());
        assertEquals(1, store.getMessages("c").size());
    }

    @Test
    void dropsIdleConversationsButKeepsActiveOnes() {
        store.updateMessages("idle", HELLO);
        store.updateMessages("active", HELLO);
        clock.advance(Duration.ofMinutes(40));
        store.getMessages("active");
        clock.advance(Duration.ofMinutes(40));

        assertEquals(0, store.getMessages("idle").size());
        assertEquals(1, store.getMessages("active").size());
    }

    private static final class MutableClock extends Clock {
        private Instant now = Instant.EPOCH;

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
