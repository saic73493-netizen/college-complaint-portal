package com.college.complaint.controller;

import com.college.complaint.dto.*;
import com.college.complaint.entity.ComplaintStatus;
import com.college.complaint.security.UserPrincipal;
import com.college.complaint.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final ComplaintService complaintService;

    @GetMapping("/complaints")
    public ResponseEntity<ApiResponse<List<ComplaintResponse>>> getAllComplaints(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) ComplaintStatus status) {
        List<ComplaintResponse> complaints = complaintService.getAdminComplaints(search, categoryId, status);
        return ResponseEntity.ok(ApiResponse.success("Fetched complaints for admin", complaints));
    }

    @GetMapping("/complaints/{id}")
    public ResponseEntity<ApiResponse<ComplaintResponse>> getComplaintById(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        ComplaintResponse response = complaintService.getComplaintDetails(id, currentUser.getId(), currentUser.getRole());
        return ResponseEntity.ok(ApiResponse.success("Complaint details retrieved", response));
    }

    @PutMapping("/complaints/{id}/status")
    public ResponseEntity<ApiResponse<ComplaintResponse>> updateComplaintStatus(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request) {
        ComplaintResponse response = complaintService.updateComplaintStatus(id, request, currentUser.getName());
        return ResponseEntity.ok(ApiResponse.success("Complaint status updated successfully", response));
    }

    @DeleteMapping("/complaints/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteComplaint(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        complaintService.deleteComplaint(id, currentUser.getId(), currentUser.getRole());
        return ResponseEntity.ok(ApiResponse.success("Complaint CMP" + id + " deleted successfully"));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getAdminStats(
            @AuthenticationPrincipal UserPrincipal currentUser) {
        DashboardStatsDTO stats = complaintService.getAdminStats(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Admin stats fetched", stats));
    }
}
