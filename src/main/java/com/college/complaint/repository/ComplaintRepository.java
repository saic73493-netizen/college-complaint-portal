package com.college.complaint.repository;

import com.college.complaint.entity.Complaint;
import com.college.complaint.entity.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByComplaintIdAndDeletedFalse(String complaintId);

    Optional<Complaint> findByIdAndDeletedFalse(Long id);

    List<Complaint> findByStudentIdAndDeletedFalseOrderByCreatedAtDesc(Long studentId);

    List<Complaint> findByDeletedFalseOrderByCreatedAtDesc();

    @Query("SELECT c FROM Complaint c WHERE c.deleted = false " +
           "AND (:categoryId IS NULL OR c.category.id = :categoryId) " +
           "AND (:status IS NULL OR c.status = :status) " +
           "AND (:search IS NULL OR LOWER(c.complaintId) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(c.student.name) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(c.student.studentId) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY c.createdAt DESC")
    List<Complaint> searchAndFilterComplaints(@Param("search") String search,
                                             @Param("categoryId") Long categoryId,
                                             @Param("status") ComplaintStatus status);

    long countByDeletedFalse();

    long countByStudentIdAndDeletedFalse(Long studentId);

    long countByStatusAndDeletedFalse(ComplaintStatus status);

    long countByStudentIdAndStatusAndDeletedFalse(Long studentId, ComplaintStatus status);

    @Query("SELECT MAX(c.id) FROM Complaint c")
    Long getMaxComplaintIdNumber();
}
