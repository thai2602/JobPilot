package com.jobportal.modules.auth.payload;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class GoogleLoginRequest {
    @NotBlank(message = "{auth.google.tokenRequired}")
    @Size(max = 8192, message = "{auth.google.tokenTooLong}")
    private String idToken;

    public String getIdToken() {
        return idToken;
    }

    public void setIdToken(String idToken) {
        this.idToken = idToken;
    }
}
