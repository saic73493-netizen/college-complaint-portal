package com.college.complaint.repository;

import com.college.complaint.entity.User;
import com.college.complaint.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByStudentId(String studentId);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByStudentIdIgnoreCase(String studentId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentIdIgnoreCase(String studentId);
    boolean existsByEmail(String email);
    boolean existsByStudentId(String studentId);
    List<User> findByRole(Role role);
}
