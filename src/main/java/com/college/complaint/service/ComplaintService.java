package com.college.complaint.service;

import com.college.complaint.dto.*;
import com.college.complaint.entity.*;
import com.college.complaint.exception.BadRequestException;
import com.college.complaint.exception.ResourceNotFoundException;
import com.college.complaint.exception.UnauthorizedException;
import com.college.complaint.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final IssueRepository issueRepository;
    private final ComplaintHistoryRepository complaintHistoryRepository;
    private final NotificationService notificationService;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

    @Transactional
    public ComplaintResponse submitComplaint(Long studentUserId, ComplaintRequest request) {
        User student = userRepository.findById(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student user not found"));

        if (student.getRole() != Role.STUDENT) {
            throw new UnauthorizedException("Only registered students can submit complaints.");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Complaint category not found"));

        Issue issue = issueRepository.findById(request.getIssueId())
                .orElseThrow(() -> new ResourceNotFoundException("Specific issue not found"));

        if (!issue.getCategory().getId().equals(category.getId())) {
            throw new BadRequestException("Selected issue does not belong to the chosen category.");
        }

        String complaintCode = generateUniqueComplaintId();

        Complaint complaint = Complaint.builder()
                .complaintId(complaintCode)
                .student(student)
                .category(category)
                .issue(issue)
                .description(request.getDescription().trim())
                .status(ComplaintStatus.PENDING)
                .deleted(false)
                .build();

        Complaint savedComplaint = complaintRepository.save(complaint);

        // Create Admin Notification for all Admin users
        List<User> admins = userRepository.findByRole(Role.ADMIN);
        String adminMsg = String.format("New Complaint Received\nComplaint ID: %s\nStudent: %s\nCategory: %s\nIssue: %s\nDate: %s",
                savedComplaint.getComplaintId(),
                student.getName(),
                category.getCategoryName(),
                issue.getIssueName(),
                savedComplaint.getCreatedAt().format(DATE_FORMATTER));

        for (User admin : admins) {
            notificationService.createNotification(admin, savedComplaint, adminMsg);
        }

        return mapToResponse(savedComplaint);
    }

    public List<ComplaintResponse> getStudentComplaints(Long studentUserId) {
        return complaintRepository.findByStudentIdAndDeletedFalseOrderByCreatedAtDesc(studentUserId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ComplaintResponse getComplaintDetails(Long complaintId, Long currentUserId, Role userRole) {
        Complaint complaint = complaintRepository.findByIdAndDeletedFalse(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with ID: " + complaintId));

        if (userRole == Role.STUDENT && !complaint.getStudent().getId().equals(currentUserId)) {
            throw new UnauthorizedException("You are not authorized to access this complaint.");
        }

        return mapToResponse(complaint);
    }

    public List<ComplaintResponse> getAdminComplaints(String search, Long categoryId, ComplaintStatus status) {
        return complaintRepository.searchAndFilterComplaints(
                (search != null && !search.trim().isEmpty()) ? search.trim() : null,
                categoryId,
                status
        ).stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public ComplaintResponse updateComplaintStatus(Long complaintId, StatusUpdateRequest request, String adminName) {
        Complaint complaint = complaintRepository.findByIdAndDeletedFalse(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with ID: " + complaintId));

        ComplaintStatus oldStatus = complaint.getStatus();
        ComplaintStatus newStatus = request.getStatus();
        String adminResponseText = request.getAdminResponse() != null ? request.getAdminResponse().trim() : "";

        complaint.setStatus(newStatus);
        if (!adminResponseText.isEmpty()) {
            complaint.setAdminResponse(adminResponseText);
        }
        complaint.setUpdatedAt(LocalDateTime.now());

        Complaint updatedComplaint = complaintRepository.save(complaint);

        // Record history
        ComplaintHistory history = ComplaintHistory.builder()
                .complaint(updatedComplaint)
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .response(adminResponseText)
                .updatedBy(adminName)
                .build();
        complaintHistoryRepository.save(history);

        // Create student notification
        String statusMsg;
        if (newStatus == ComplaintStatus.IN_PROGRESS) {
            statusMsg = String.format("Complaint %s is now In Progress.", updatedComplaint.getComplaintId());
        } else if (newStatus == ComplaintStatus.ISSUE_SOLVED) {
            statusMsg = String.format("Complaint %s has been marked as Issue Solved.", updatedComplaint.getComplaintId());
        } else if (newStatus == ComplaintStatus.REJECTED) {
            statusMsg = String.format("Complaint %s has been Rejected.", updatedComplaint.getComplaintId());
        } else {
            statusMsg = String.format("Complaint %s status updated to %s.", updatedComplaint.getComplaintId(), newStatus.getDisplayName());
        }

        if (!adminResponseText.isEmpty()) {
            statusMsg += " Response: " + adminResponseText;
        }

        notificationService.createNotification(updatedComplaint.getStudent(), updatedComplaint, statusMsg);

        return mapToResponse(updatedComplaint);
    }

    @Transactional
    public void deleteComplaint(Long complaintId, Long currentUserId, Role userRole) {
        Complaint complaint = complaintRepository.findByIdAndDeletedFalse(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with ID: " + complaintId));

        if (userRole == Role.STUDENT && !complaint.getStudent().getId().equals(currentUserId)) {
            throw new UnauthorizedException("You are not authorized to delete another student's complaint.");
        }

        complaint.setDeleted(true);
        complaint.setDeletedAt(LocalDateTime.now());
        complaintRepository.save(complaint);
    }

    public List<ComplaintHistoryDTO> getComplaintHistory(Long complaintId, Long currentUserId, Role userRole) {
        Complaint complaint = complaintRepository.findByIdAndDeletedFalse(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with ID: " + complaintId));

        if (userRole == Role.STUDENT && !complaint.getStudent().getId().equals(currentUserId)) {
            throw new UnauthorizedException("You are not authorized to view this complaint history.");
        }

        return complaintHistoryRepository.findByComplaintIdOrderByUpdatedAtDesc(complaint.getId()).stream()
                .map(h -> ComplaintHistoryDTO.builder()
                        .id(h.getId())
                        .complaintId(h.getComplaint().getId())
                        .oldStatus(h.getOldStatus())
                        .oldStatusDisplayName(h.getOldStatus().getDisplayName())
                        .newStatus(h.getNewStatus())
                        .newStatusDisplayName(h.getNewStatus().getDisplayName())
                        .response(h.getResponse())
                        .updatedBy(h.getUpdatedBy())
                        .updatedAt(h.getUpdatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    public DashboardStatsDTO getStudentStats(Long studentUserId) {
        long total = complaintRepository.countByStudentIdAndDeletedFalse(studentUserId);
        long pending = complaintRepository.countByStudentIdAndStatusAndDeletedFalse(studentUserId, ComplaintStatus.PENDING);
        long inProgress = complaintRepository.countByStudentIdAndStatusAndDeletedFalse(studentUserId, ComplaintStatus.IN_PROGRESS);
        long solved = complaintRepository.countByStudentIdAndStatusAndDeletedFalse(studentUserId, ComplaintStatus.ISSUE_SOLVED);
        long rejected = complaintRepository.countByStudentIdAndStatusAndDeletedFalse(studentUserId, ComplaintStatus.REJECTED);
        long unreadNotifs = notificationService.getUnreadCount(studentUserId);

        return DashboardStatsDTO.builder()
                .totalComplaints(total)
                .pendingComplaints(pending)
                .inProgressComplaints(inProgress)
                .solvedComplaints(solved)
                .rejectedComplaints(rejected)
                .unreadNotifications(unreadNotifs)
                .build();
    }

    public DashboardStatsDTO getAdminStats(Long adminUserId) {
        long total = complaintRepository.countByDeletedFalse();
        long pending = complaintRepository.countByStatusAndDeletedFalse(ComplaintStatus.PENDING);
        long inProgress = complaintRepository.countByStatusAndDeletedFalse(ComplaintStatus.IN_PROGRESS);
        long solved = complaintRepository.countByStatusAndDeletedFalse(ComplaintStatus.ISSUE_SOLVED);
        long rejected = complaintRepository.countByStatusAndDeletedFalse(ComplaintStatus.REJECTED);
        long unreadNotifs = notificationService.getUnreadCount(adminUserId);

        return DashboardStatsDTO.builder()
                .totalComplaints(total)
                .newComplaints(pending)
                .pendingComplaints(pending)
                .inProgressComplaints(inProgress)
                .solvedComplaints(solved)
                .rejectedComplaints(rejected)
                .unreadNotifications(unreadNotifs)
                .build();
    }

    private synchronized String generateUniqueComplaintId() {
        Long maxId = complaintRepository.getMaxComplaintIdNumber();
        long nextNum = (maxId != null ? maxId : 0) + 10001;
        return "CMP" + nextNum;
    }

    private ComplaintResponse mapToResponse(Complaint c) {
        return ComplaintResponse.builder()
                .id(c.getId())
                .complaintId(c.getComplaintId())
                .studentDatabaseId(c.getStudent().getId())
                .studentName(c.getStudent().getName())
                .studentId(c.getStudent().getStudentId())
                .studentEmail(c.getStudent().getEmail())
                .department(c.getStudent().getDepartment())
                .year(c.getStudent().getYear())
                .categoryId(c.getCategory().getId())
                .categoryName(c.getCategory().getCategoryName())
                .issueId(c.getIssue().getId())
                .issueName(c.getIssue().getIssueName())
                .description(c.getDescription())
                .status(c.getStatus())
                .statusDisplayName(c.getStatus().getDisplayName())
                .adminResponse(c.getAdminResponse())
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .build();
    }
}
