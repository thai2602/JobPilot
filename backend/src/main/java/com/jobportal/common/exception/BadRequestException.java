package com.jobportal.common.exception;

import org.springframework.http.HttpStatus;

/** 400: the request is well-formed but violates a business rule. */
public class BadRequestException extends ApiException {

    public BadRequestException(String code, Object... args) {
        super(HttpStatus.BAD_REQUEST, code, args);
    }
}
