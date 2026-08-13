package com.college.complaint.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintRequest {

    @NotNull(message = "Category is required")
    private Long categoryId;

    @NotNull(message = "Specific issue is required")
    private Long issueId;

    @NotBlank(message = "Complaint description is required")
    private String description;

    private String attachmentUrl;
}
