package com.jobportal.modules.auth;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Giới hạn số lần gọi đăng nhập / đăng ký từ một IP, để chống dò mật khẩu. */
@Getter
@Setter
@ConfigurationProperties(prefix = "auth.rate-limit")
public class AuthRateLimitProperties {

    private boolean enabled = true;
    private int perMinute = 10;
    private int perDay = 200;
}
