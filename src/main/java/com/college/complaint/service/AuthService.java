package com.college.complaint.service;

import com.college.complaint.dto.*;
import com.college.complaint.entity.Role;
import com.college.complaint.entity.User;
import com.college.complaint.exception.BadRequestException;
import com.college.complaint.repository.UserRepository;
import com.college.complaint.security.JwtTokenProvider;
import com.college.complaint.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthResponse registerStudent(RegisterRequest request) {
        String trimmedEmail = request.getEmail().trim().toLowerCase();
        String trimmedStudentId = request.getStudentId().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(trimmedEmail)) {
            throw new BadRequestException("Email address '" + trimmedEmail + "' is already registered.");
        }

        if (userRepository.existsByStudentIdIgnoreCase(trimmedStudentId)) {
            throw new BadRequestException("Student ID '" + trimmedStudentId + "' is already registered.");
        }

        User user = User.builder()
                .name(request.getName().trim())
                .studentId(trimmedStudentId)
                .email(trimmedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.STUDENT)
                .department(request.getDepartment().trim())
                .year(request.getYear())
                .build();

        User savedUser = userRepository.save(user);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(savedUser.getEmail(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = tokenProvider.generateToken(authentication);

        return AuthResponse.builder()
                .token(token)
                .id(savedUser.getId())
                .name(savedUser.getName())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .studentId(savedUser.getStudentId())
                .department(savedUser.getDepartment())
                .year(savedUser.getYear())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = request.getEmail() != null ? request.getEmail().trim() : "";
        String password = request.getPassword() != null ? request.getPassword() : "";

        if (identifier.isEmpty() || password.isEmpty()) {
            throw new BadRequestException("Email/Student ID and Password are required.");
        }

        // 1. Direct Lookup by Email or Student ID (Case-insensitive)
        User user = userRepository.findByEmailIgnoreCase(identifier)
                .orElseGet(() -> userRepository.findByStudentIdIgnoreCase(identifier)
                        .orElseThrow(() -> new BadRequestException("No registered user found with email or student ID: '" + identifier + "'.")));

        // 2. Role Verification
        if (request.getRole() != null && !request.getRole().isEmpty()) {
            try {
                Role expectedRole = Role.valueOf(request.getRole().toUpperCase());
                if (user.getRole() != expectedRole) {
                    String correctRoleLabel = (user.getRole() == Role.ADMIN) ? "Admin / College Office" : "Student";
                    throw new BadRequestException("Role mismatch: This account belongs to a " + user.getRole().name() + ". Please select '" + correctRoleLabel + "' radio option on the login form.");
                }
            } catch (IllegalArgumentException ignored) {}
        }

        // 3. Password Verification
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new BadRequestException("Incorrect password entered for " + identifier + ". Please check your password.");
        }

        // 4. Authenticate Context & Issue JWT
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), password)
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = tokenProvider.generateToken(authentication);

        return AuthResponse.builder()
                .token(token)
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .studentId(user.getStudentId())
                .department(user.getDepartment())
                .year(user.getYear())
                .build();
    }
}
