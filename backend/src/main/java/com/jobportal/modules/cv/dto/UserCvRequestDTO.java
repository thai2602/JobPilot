package com.jobportal.modules.cv.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.util.List;
import java.util.Map;

/**
 * Create/update payload for a CV. Size limits mirror the column lengths of the CV entities so that
 * oversized input is a 400 instead of a database error. Also used as the result of CV extraction.
 */
@Data
public class UserCvRequestDTO {
    private static final int MAX_ITEMS = 100;

    private Long templateId;

    @NotBlank(message = "{cv.name.required}")
    @Size(max = 255, message = "{cv.name.tooLong}")
    private String cvName;

    @Size(max = 255, message = "{cv.fullName.tooLong}")
    private String fullName;

    @Size(max = 255, message = "{cv.jobTitle.tooLong}")
    private String jobTitle;

    private String summary;

    @Size(max = 20, message = "{cv.phone.tooLong}")
    private String phone;

    @Size(max = 255, message = "{cv.email.tooLong}")
    private String email;

    @Size(max = 255, message = "{cv.location.tooLong}")
    private String location;

    private String avatarUrl;
    private Map<String, Object> cvData;
    private Map<String, Object> settings;
    private String fileUrl;

    @Size(max = MAX_ITEMS, message = "{cv.skills.tooMany}")
    private List<@Valid SkillDTO> skills;

    @Size(max = MAX_ITEMS, message = "{cv.experiences.tooMany}")
    private List<@Valid ExperienceDTO> experiences;

    @Size(max = MAX_ITEMS, message = "{cv.projects.tooMany}")
    private List<@Valid ProjectDTO> projects;

    @Size(max = MAX_ITEMS, message = "{cv.educations.tooMany}")
    private List<@Valid EducationDTO> educations;

    @Size(max = MAX_ITEMS, message = "{cv.attachments.tooMany}")
    private List<@Valid AttachmentDTO> attachments;

    @Size(max = MAX_ITEMS, message = "{cv.socials.tooMany}")
    private List<@Valid SocialDTO> socials;

    @Data
    public static class SkillDTO {
        private Long skillId;

        @Size(max = 150, message = "{cv.skillName.tooLong}")
        private String skillName;

        @Size(max = 50, message = "{cv.skillLevel.tooLong}")
        private String level;
    }

    @Data
    public static class ExperienceDTO {
        @Size(max = 255, message = "{cv.company.tooLong}")
        private String company;

        @Size(max = 255, message = "{cv.position.tooLong}")
        private String position;

        @Size(max = 20, message = "{cv.startDate.tooLong}")
        private String startDate;

        @Size(max = 20, message = "{cv.endDate.tooLong}")
        private String endDate;

        private String description;
        private String[] technologies;
    }

    @Data
    public static class ProjectDTO {
        @Size(max = 255, message = "{cv.projectName.tooLong}")
        private String name;

        private String description;
        private String[] technologies;
        private String link;
    }

    @Data
    public static class EducationDTO {
        @Size(max = 255, message = "{cv.school.tooLong}")
        private String school;

        @Size(max = 255, message = "{cv.major.tooLong}")
        private String major;

        @Size(max = 20, message = "{cv.startDate.tooLong}")
        private String startDate;

        @Size(max = 20, message = "{cv.endDate.tooLong}")
        private String endDate;
    }

    @Data
    public static class AttachmentDTO {
        @Size(max = 50, message = "{cv.attachmentType.tooLong}")
        private String type;

        @Size(max = 255, message = "{cv.attachmentName.tooLong}")
        private String name;

        @Size(max = 255, message = "{cv.organization.tooLong}")
        private String organization;

        @Size(max = 50, message = "{cv.yearOrLevel.tooLong}")
        private String yearOrLevel;

        private String description;
    }

    @Data
    public static class SocialDTO {
        @Size(max = 50, message = "{cv.platform.tooLong}")
        private String platform;

        private String url;
    }
}
