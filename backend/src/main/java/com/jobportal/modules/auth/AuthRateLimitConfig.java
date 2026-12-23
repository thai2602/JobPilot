package com.jobportal.modules.auth;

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

    public AuthRateLimitConfig(AuthRateLimitProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        ChatbotRateLimitProperties limits = new ChatbotRateLimitProperties();
        limits.setEnabled(properties.isEnabled());
        limits.setAnonymous(new ChatbotRateLimitProperties.Limit(properties.getPerMinute(), properties.getPerDay()));
        registry.addInterceptor(new ChatbotRateLimitInterceptor(limits, null, Clock.systemUTC(),
                        "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau."))
                .addPathPatterns("/api/auth/login", "/api/auth/register", "/api/auth/google");
    }
}
