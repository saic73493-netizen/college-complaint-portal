package com.college.complaint.dto;

import com.college.complaint.entity.ComplaintStatus;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintHistoryDTO {
    private Long id;
    private Long complaintId;
    private ComplaintStatus oldStatus;
    private String oldStatusDisplayName;
    private ComplaintStatus newStatus;
    private String newStatusDisplayName;
    private String response;
    private String updatedBy;
    private LocalDateTime updatedAt;
}
