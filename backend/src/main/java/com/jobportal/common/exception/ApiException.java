package com.jobportal.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Business error with an HTTP status and a message that is safe to show to API clients.
 * The message is a key in {@code messages.properties}; {@link GlobalExceptionHandler} renders it in
 * the caller's language. For 5xx the cause is logged, never returned.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final transient Object[] args;

    public ApiException(HttpStatus status, String code, Object... args) {
        super(code);
        this.status = status;
        this.args = args;
    }

    public ApiException(HttpStatus status, String code, Throwable cause) {
        super(code, cause);
        this.status = status;
        this.args = null;
    }

    public HttpStatus getStatus() {
        return status;
    }

    /** Giá trị điền vào {0}, {1}... của thông báo. */
    public Object[] getArgs() {
        return args;
    }
}
