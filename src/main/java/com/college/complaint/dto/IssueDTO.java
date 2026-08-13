package com.college.complaint.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueDTO {
    private Long id;
    private Long categoryId;
    private String categoryName;
    private String issueName;
}
