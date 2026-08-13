package com.college.complaint.controller;

import com.college.complaint.dto.*;
import com.college.complaint.security.UserPrincipal;
import com.college.complaint.service.ComplaintService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintService complaintService;

    @PostMapping
    public ResponseEntity<ApiResponse<ComplaintResponse>> submitComplaint(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody ComplaintRequest request) {
        ComplaintResponse response = complaintService.submitComplaint(currentUser.getId(), request);
        return new ResponseEntity<>(ApiResponse.success("Complaint submitted successfully. Your Complaint ID is " + response.getComplaintId(), response), HttpStatus.CREATED);
    }

    @GetMapping("/my-complaints")
    public ResponseEntity<ApiResponse<List<ComplaintResponse>>> getMyComplaints(
            @AuthenticationPrincipal UserPrincipal currentUser) {
        List<ComplaintResponse> complaints = complaintService.getStudentComplaints(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Fetched student complaints", complaints));
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<ApiResponse<List<ComplaintResponse>>> getComplaintsByStudent(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long studentId) {
        List<ComplaintResponse> complaints = complaintService.getStudentComplaints(studentId);
        return ResponseEntity.ok(ApiResponse.success("Fetched complaints for student", complaints));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ComplaintResponse>> getComplaintDetails(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        ComplaintResponse response = complaintService.getComplaintDetails(id, currentUser.getId(), currentUser.getRole());
        return ResponseEntity.ok(ApiResponse.success("Complaint details retrieved", response));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<ApiResponse<List<ComplaintHistoryDTO>>> getComplaintHistory(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        List<ComplaintHistoryDTO> history = complaintService.getComplaintHistory(id, currentUser.getId(), currentUser.getRole());
        return ResponseEntity.ok(ApiResponse.success("Complaint history retrieved", history));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteComplaint(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        complaintService.deleteComplaint(id, currentUser.getId(), currentUser.getRole());
        return ResponseEntity.ok(ApiResponse.success("Complaint deleted successfully"));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getStudentStats(
            @AuthenticationPrincipal UserPrincipal currentUser) {
        DashboardStatsDTO stats = complaintService.getStudentStats(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Dashboard statistics fetched", stats));
    }
}
