package com.college.complaint.dto;

import com.college.complaint.entity.ComplaintStatus;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintResponse {
    private Long id;
    private String complaintId;
    
    // Student Information
    private Long studentDatabaseId;
    private String studentName;
    private String studentId;
    private String studentEmail;
    private String department;
    private Integer year;

    // Category & Issue Information
    private Long categoryId;
    private String categoryName;
    private Long issueId;
    private String issueName;

    // Complaint Details
    private String description;
    private ComplaintStatus status;
    private String statusDisplayName;
    private String adminResponse;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
