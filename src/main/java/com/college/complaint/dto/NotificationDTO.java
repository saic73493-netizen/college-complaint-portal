package com.college.complaint.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDTO {
    private Long id;
    private Long userId;
    private Long complaintId;
    private String complaintCode;
    private String message;
    private boolean isRead;
    private LocalDateTime createdAt;
}
