package com.jobportal.modules.savedjob;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class SavedJobRequest {
    @NotNull(message = "{savedJob.jobId.required}")
    @Positive(message = "{savedJob.jobId.invalid}")
    private Long jobId;
}
