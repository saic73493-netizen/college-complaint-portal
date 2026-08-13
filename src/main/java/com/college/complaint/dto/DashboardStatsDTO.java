package com.college.complaint.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDTO {
    private long totalComplaints;
    private long newComplaints;
    private long pendingComplaints;
    private long inProgressComplaints;
    private long solvedComplaints;
    private long rejectedComplaints;
    private long unreadNotifications;
}
