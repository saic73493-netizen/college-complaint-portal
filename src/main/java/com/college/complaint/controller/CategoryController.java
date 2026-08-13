package com.college.complaint.controller;

import com.college.complaint.dto.ApiResponse;
import com.college.complaint.dto.CategoryDTO;
import com.college.complaint.dto.IssueDTO;
import com.college.complaint.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryDTO>>> getAllCategories() {
        List<CategoryDTO> categories = categoryService.getAllCategories();
        return ResponseEntity.ok(ApiResponse.success("Fetched categories", categories));
    }

    @GetMapping("/categories/{categoryId}/issues")
    public ResponseEntity<ApiResponse<List<IssueDTO>>> getIssuesByCategory(@PathVariable Long categoryId) {
        List<IssueDTO> issues = categoryService.getIssuesByCategoryId(categoryId);
        return ResponseEntity.ok(ApiResponse.success("Fetched issues for category", issues));
    }

    // Admin Category Management
    @PostMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CategoryDTO>> createCategory(@RequestBody Map<String, String> body) {
        String categoryName = body.get("categoryName");
        CategoryDTO category = categoryService.createCategory(categoryName);
        return new ResponseEntity<>(ApiResponse.success("Category created successfully", category), HttpStatus.CREATED);
    }

    @PutMapping("/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CategoryDTO>> updateCategory(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String categoryName = body.get("categoryName");
        CategoryDTO category = categoryService.updateCategory(id, categoryName);
        return ResponseEntity.ok(ApiResponse.success("Category updated successfully", category));
    }

    @DeleteMapping("/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(@PathVariable Long id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.ok(ApiResponse.success("Category deleted successfully"));
    }

    // Admin Issue Management
    @PostMapping("/admin/issues")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<IssueDTO>> addIssueToCategory(@RequestBody Map<String, Object> body) {
        Long categoryId = Long.valueOf(body.get("categoryId").toString());
        String issueName = body.get("issueName").toString();
        IssueDTO issue = categoryService.addIssueToCategory(categoryId, issueName);
        return new ResponseEntity<>(ApiResponse.success("Issue added successfully", issue), HttpStatus.CREATED);
    }

    @DeleteMapping("/admin/issues/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteIssue(@PathVariable Long id) {
        categoryService.deleteIssue(id);
        return ResponseEntity.ok(ApiResponse.success("Issue deleted successfully"));
    }
}
