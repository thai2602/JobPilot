package com.jobportal.modules.auth;

import org.springframework.context.MessageSource;
import com.jobportal.modules.chatbot.config.ChatbotRateLimitInterceptor;
import com.jobportal.modules.chatbot.config.ChatbotRateLimitProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Clock;

@Configuration
@EnableConfigurationProperties(AuthRateLimitProperties.class)
public class AuthRateLimitConfig implements WebMvcConfigurer {

    private final AuthRateLimitProperties properties;

    private final MessageSource messages;

    public AuthRateLimitConfig(AuthRateLimitProperties properties, MessageSource messages) {
        this.properties = properties;
        this.messages = messages;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        ChatbotRateLimitProperties limits = new ChatbotRateLimitProperties();
        limits.setEnabled(properties.isEnabled());
        limits.setAnonymous(new ChatbotRateLimitProperties.Limit(properties.getPerMinute(), properties.getPerDay()));
        registry.addInterceptor(new ChatbotRateLimitInterceptor(limits, null, Clock.systemUTC(),
                        messages, "auth.rateLimit"))
                .addPathPatterns("/api/auth/login", "/api/auth/register", "/api/auth/google");
    }
}
