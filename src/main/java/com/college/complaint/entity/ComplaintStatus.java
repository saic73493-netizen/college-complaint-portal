package com.college.complaint.entity;

public enum ComplaintStatus {
    PENDING,
    IN_PROGRESS,
    ISSUE_SOLVED,
    REJECTED;

    public String getDisplayName() {
        switch (this) {
            case PENDING: return "Pending";
            case IN_PROGRESS: return "In Progress";
            case ISSUE_SOLVED: return "Issue Solved";
            case REJECTED: return "Rejected";
            default: return name();
        }
    }
}
