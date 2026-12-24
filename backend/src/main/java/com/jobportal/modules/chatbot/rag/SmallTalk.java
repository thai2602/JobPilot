package com.jobportal.modules.chatbot.rag;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;

/** Nhận ra câu chào, cảm ơn, đáp ngắn: những tin nhắn không cần tìm tài liệu. */
public final class SmallTalk {

    private static final int MAX_WORDS = 5;

    /** Tin nhắn chỉ được coi là xã giao khi MỌI từ đều nằm trong danh sách này. */
    private static final Set<String> WORDS = Set.of(
            "hi", "hello", "helo", "halo", "hey", "alo", "xin", "chào", "chao",
            "bạn", "ban", "ad", "admin", "bot", "ơi", "oi", "nhé", "nhe", "nha", "ạ",
            "cảm", "cám", "cam", "ơn", "thanks", "thank", "you", "tks", "thx",
            "ok", "okay", "oke", "okie", "vâng", "dạ", "ừ", "uh", "uhm",
            "tạm", "biệt", "bye", "goodbye");

    private SmallTalk() {
    }

    public static boolean matches(String message) {
        if (message == null) {
            return false;
        }
        String[] words = Arrays.stream(Normalizer.normalize(message, Normalizer.Form.NFC)
                        .toLowerCase(Locale.ROOT)
                        .split("[^\\p{L}\\p{M}\\p{N}]+"))
                .filter(word -> !word.isEmpty())
                .toArray(String[]::new);
        return words.length > 0 && words.length <= MAX_WORDS && Arrays.stream(words).allMatch(WORDS::contains);
    }
}
