package com.jobportal.security;

import com.jobportal.modules.auth.AuthController;
import com.jobportal.modules.auth.AuthService;
import com.jobportal.modules.cv.CvController;
import com.jobportal.modules.cv.CvExtractionAgnosticService;
import com.jobportal.modules.cv.CvService;
import com.jobportal.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Login guessing and LLM-backed CV extraction are both throttled. */
@WebMvcTest(controllers = {AuthController.class, CvController.class}, properties = {
        "auth.rate-limit.per-minute=2",
        "chatbot.rate-limit.authenticated.per-minute=2"
})
@Import({SecurityConfig.class, CurrentUserService.class})
class ApiRateLimitWebMvcTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private AuthService authService;
    @MockitoBean private CvService cvService;
    @MockitoBean private CvExtractionAgnosticService extractionService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider jwtTokenProvider;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @Test
    void loginIsThrottledPerIpEvenAcrossAccounts() throws Exception {
        login("10.1.0.1", "a@example.com").andExpect(status().isOk());
        login("10.1.0.1", "b@example.com").andExpect(status().isOk());
        login("10.1.0.1", "c@example.com").andExpect(status().isTooManyRequests());
        login("10.1.0.2", "a@example.com").andExpect(status().isOk());
    }

    @Test
    void cvExtractionIsThrottledPerAccount() throws Exception {
        extract(7L).andExpect(status().isOk());
        extract(7L).andExpect(status().isOk());
        extract(7L).andExpect(status().isTooManyRequests());

        verify(extractionService, times(2)).extractCvData(any());
    }

    private ResultActions login(String ip, String email) throws Exception {
        return mockMvc.perform(post("/api/auth/login")
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}"));
    }

    private ResultActions extract(long userId) throws Exception {
        return mockMvc.perform(multipart("/api/cvs/extract")
                .file(new MockMultipartFile("file", "cv.pdf", "application/pdf", new byte[]{1}))
                .with(user(new CustomUserDetails(userId, "u@example.com", "hash", List.of()))));
    }
}
