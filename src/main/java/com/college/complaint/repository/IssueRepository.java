package com.college.complaint.repository;

import com.college.complaint.entity.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IssueRepository extends JpaRepository<Issue, Long> {
    List<Issue> findByCategoryIdOrderByIssueNameAsc(Long categoryId);
    List<Issue> findByCategoryCategoryNameOrderByIssueNameAsc(String categoryName);
    boolean existsByCategoryIdAndIssueName(Long categoryId, String issueName);
}
