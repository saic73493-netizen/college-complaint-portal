package com.college.complaint.service;

import com.college.complaint.dto.CategoryDTO;
import com.college.complaint.dto.IssueDTO;
import com.college.complaint.entity.Category;
import com.college.complaint.entity.Issue;
import com.college.complaint.exception.BadRequestException;
import com.college.complaint.exception.ResourceNotFoundException;
import com.college.complaint.repository.CategoryRepository;
import com.college.complaint.repository.IssueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final IssueRepository issueRepository;

    public List<CategoryDTO> getAllCategories() {
        return categoryRepository.findAllByOrderByCategoryNameAsc().stream()
                .map(this::mapCategoryToDTO)
                .collect(Collectors.toList());
    }

    public List<IssueDTO> getIssuesByCategoryId(Long categoryId) {
        return issueRepository.findByCategoryIdOrderByIssueNameAsc(categoryId).stream()
                .map(this::mapIssueToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public CategoryDTO createCategory(String categoryName) {
        String trimmed = categoryName.trim();
        if (categoryRepository.existsByCategoryName(trimmed)) {
            throw new BadRequestException("Category already exists: " + trimmed);
        }

        Category category = Category.builder()
                .categoryName(trimmed)
                .build();

        Category saved = categoryRepository.save(category);
        return mapCategoryToDTO(saved);
    }

    @Transactional
    public CategoryDTO updateCategory(Long id, String categoryName) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));

        String trimmed = categoryName.trim();
        category.setCategoryName(trimmed);
        Category saved = categoryRepository.save(category);
        return mapCategoryToDTO(saved);
    }

    @Transactional
    public void deleteCategory(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Category not found with id: " + id);
        }
        categoryRepository.deleteById(id);
    }

    @Transactional
    public IssueDTO addIssueToCategory(Long categoryId, String issueName) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));

        String trimmed = issueName.trim();
        if (issueRepository.existsByCategoryIdAndIssueName(categoryId, trimmed)) {
            throw new BadRequestException("Issue already exists in this category: " + trimmed);
        }

        Issue issue = Issue.builder()
                .category(category)
                .issueName(trimmed)
                .build();

        Issue saved = issueRepository.save(issue);
        return mapIssueToDTO(saved);
    }

    @Transactional
    public void deleteIssue(Long issueId) {
        if (!issueRepository.existsById(issueId)) {
            throw new ResourceNotFoundException("Issue not found with id: " + issueId);
        }
        issueRepository.deleteById(issueId);
    }

    private CategoryDTO mapCategoryToDTO(Category category) {
        List<IssueDTO> issueDTOs = category.getIssues() != null
                ? category.getIssues().stream().map(this::mapIssueToDTO).collect(Collectors.toList())
                : List.of();

        return CategoryDTO.builder()
                .id(category.getId())
                .categoryName(category.getCategoryName())
                .issues(issueDTOs)
                .build();
    }

    private IssueDTO mapIssueToDTO(Issue issue) {
        return IssueDTO.builder()
                .id(issue.getId())
                .categoryId(issue.getCategory().getId())
                .categoryName(issue.getCategory().getCategoryName())
                .issueName(issue.getIssueName())
                .build();
    }
}
