package com.college.complaint.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginRequest {

    @NotBlank(message = "Email or Student ID is required")
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    private String role; // "STUDENT" or "ADMIN"
}
