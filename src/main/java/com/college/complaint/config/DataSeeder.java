package com.college.complaint.config;

import com.college.complaint.entity.*;
import com.college.complaint.repository.CategoryRepository;
import com.college.complaint.repository.IssueRepository;
import com.college.complaint.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final IssueRepository issueRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        seedAdminUser();
        seedCategoriesAndIssues();
    }

    private void seedAdminUser() {
        userRepository.findByEmailIgnoreCase("admin@college.edu").ifPresentOrElse(
            admin -> {
                admin.setPassword(passwordEncoder.encode("admin123"));
                admin.setRole(Role.ADMIN);
                userRepository.save(admin);
                System.out.println(">>> Default Admin User Verified & Ready: admin@college.edu / admin123 <<<");
            },
            () -> {
                User admin = User.builder()
                        .name("College Admin Office")
                        .email("admin@college.edu")
                        .password(passwordEncoder.encode("admin123"))
                        .role(Role.ADMIN)
                        .studentId("ADMIN001")
                        .department("Administration")
                        .year(0)
                        .build();
                userRepository.save(admin);
                System.out.println(">>> Default Admin User Created: admin@college.edu / admin123 <<<");
            }
        );
    }

    private void seedCategoriesAndIssues() {
        if (categoryRepository.count() > 0) {
            return;
        }

        Map<String, List<String>> categoriesWithIssues = Map.ofEntries(
                Map.entry("Classroom", List.of("Fan/AC problem", "Light problem", "Projector problem", "Broken furniture", "Classroom cleanliness", "Other")),
                Map.entry("Laboratory", List.of("Computer not working", "Software problem", "Internet problem", "Lab equipment problem", "Lab cleanliness", "Other")),
                Map.entry("Library", List.of("Book availability", "Seating problem", "Computer problem", "Library timing", "Other")),
                Map.entry("Hostel", List.of("Room maintenance", "Water problem", "Electricity problem", "Cleanliness", "Internet problem", "Other")),
                Map.entry("Canteen", List.of("Food quality", "Cleanliness", "Drinking water", "Seating problem", "Other")),
                Map.entry("Transportation", List.of("Bus timing", "Bus route", "Bus maintenance", "Driver/conductor issue", "Other")),
                Map.entry("Wi-Fi / Internet", List.of("No internet", "Slow internet", "Wi-Fi connection problem", "Other")),
                Map.entry("Electricity", List.of("Power problem", "Fan problem", "Light problem", "Other")),
                Map.entry("Water Supply", List.of("No water", "Drinking water problem", "Water leakage", "Other")),
                Map.entry("Cleanliness", List.of("Classroom cleanliness", "Hostel cleanliness", "Washroom cleanliness", "Campus cleanliness", "Other")),
                Map.entry("Campus Facilities", List.of("Furniture", "Parking", "Sports facilities", "Common area", "Other")),
                Map.entry("Security", List.of("Security concern", "Lost item", "Entry/exit issue", "Other")),
                Map.entry("Academic Issues", List.of("Faculty-related academic issue", "Course-related issue", "Timetable issue", "Other")),
                Map.entry("Examination", List.of("Exam schedule", "Exam hall", "Hall ticket", "Result-related issue", "Other")),
                Map.entry("Other", List.of("General complaint", "Suggestion", "Feedback", "Other"))
        );

        for (Map.Entry<String, List<String>> entry : categoriesWithIssues.entrySet()) {
            Category category = Category.builder()
                    .categoryName(entry.getKey())
                    .build();
            Category savedCat = categoryRepository.save(category);

            for (String issueName : entry.getValue()) {
                Issue issue = Issue.builder()
                        .category(savedCat)
                        .issueName(issueName)
                        .build();
                issueRepository.save(issue);
            }
        }
        System.out.println(">>> Default Complaint Categories and Issues Seeded Successfully <<<");
    }
}
