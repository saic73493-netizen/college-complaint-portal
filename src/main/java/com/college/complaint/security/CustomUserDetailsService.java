package com.college.complaint.security;

import com.college.complaint.entity.User;
import com.college.complaint.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String emailOrStudentId) throws UsernameNotFoundException {
        String trimmed = emailOrStudentId != null ? emailOrStudentId.trim() : "";
        User user = userRepository.findByEmailIgnoreCase(trimmed)
                .orElseGet(() -> userRepository.findByStudentIdIgnoreCase(trimmed)
                        .orElseThrow(() -> new UsernameNotFoundException("User not found with email or student ID: " + trimmed)));

        return UserPrincipal.create(user);
    }

    public UserDetails loadUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));

        return UserPrincipal.create(user);
    }
}
