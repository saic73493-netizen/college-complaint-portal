/* ==========================================================================
   Campus Complaint Management System - Core JavaScript Application Client
   ========================================================================== */

const API_BASE = '/api';

// Global State
let currentUser = null;
let authToken = localStorage.getItem('complaint_token') || null;
let loadedCategories = [];
let allAdminComplaints = [];
let activeDeleteTargetId = null;
let activeDetailComplaintId = null;

// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

// App Initialization
function initApp() {
    const savedUser = localStorage.getItem('complaint_user');
    if (authToken && savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            showAuthenticatedUI();
        } catch (e) {
            logout();
        }
    } else {
        showAuthSection();
    }
}

// Event Listeners Setup
function setupEventListeners() {
    // Auth Forms
    document.getElementById('login-form').addEventListener('submit', handleLoginSubmit);
    document.getElementById('register-form').addEventListener('submit', handleRegisterSubmit);

    // Complaint Forms
    document.getElementById('submit-complaint-form').addEventListener('submit', handleSubmitComplaint);

    // Notification Bell Click
    document.getElementById('notif-bell-btn').addEventListener('click', () => switchTab('notifications-page'));
    document.getElementById('logout-btn').addEventListener('click', logout);
}

// ================= API WRAPPER =================
async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    const config = {
        method,
        headers
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                if (endpoint.includes('/auth/login') || endpoint.includes('/auth/register')) {
                    throw new Error(data.message || 'Invalid credentials or unauthorized access');
                }
                showToast(data.message || 'Session expired or unauthorized', 'danger');
                logout();
                throw new Error('Unauthorized');
            }
            throw new Error(data.message || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error);
        throw error;
    }
}

// ================= AUTHENTICATION LOGIC =================
function switchAuthTab(tab) {
    const loginBtn = document.getElementById('tab-login-btn');
    const regBtn = document.getElementById('tab-register-btn');
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');

    if (tab === 'login') {
        loginBtn.classList.add('active');
        regBtn.classList.remove('active');
        loginForm.style.display = 'block';
        regForm.style.display = 'none';
    } else {
        regBtn.classList.add('active');
        loginBtn.classList.remove('active');
        regForm.style.display = 'block';
        loginForm.style.display = 'none';
    }
}

function updateRoleUI(role) {
    const studentOpt = document.getElementById('role-opt-student');
    const adminOpt = document.getElementById('role-opt-admin');

    if (role === 'STUDENT') {
        studentOpt.classList.add('active');
        adminOpt.classList.remove('active');
    } else {
        adminOpt.classList.add('active');
        studentOpt.classList.remove('active');
    }
}

async function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const role = document.querySelector('input[name="loginRole"]:checked').value;

    try {
        const res = await apiCall('/auth/login', 'POST', { email, password, role });
        if (res.success) {
            authToken = res.data.token;
            currentUser = res.data;
            localStorage.setItem('complaint_token', authToken);
            localStorage.setItem('complaint_user', JSON.stringify(currentUser));
            
            showToast('Login successful! Welcome back.', 'success');
            showAuthenticatedUI();
        }
    } catch (err) {
        showToast(err.message || 'Login failed', 'danger');
    }
}

async function handleRegisterSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const studentId = document.getElementById('reg-student-id').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const department = document.getElementById('reg-dept').value;
    const year = parseInt(document.getElementById('reg-year').value);

    try {
        const res = await apiCall('/auth/register', 'POST', {
            name, studentId, email, password, department, year
        });

        if (res.success) {
            authToken = res.data.token;
            currentUser = res.data;
            localStorage.setItem('complaint_token', authToken);
            localStorage.setItem('complaint_user', JSON.stringify(currentUser));

            showToast('Registration successful!', 'success');
            showAuthenticatedUI();
        }
    } catch (err) {
        showToast(err.message || 'Registration failed', 'danger');
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('complaint_token');
    localStorage.removeItem('complaint_user');
    showAuthSection();
    showToast('Logged out successfully', 'info');
}

// ================= UI VIEW SWITCHING =================
function showAuthSection() {
    document.getElementById('nav-user-panel').style.display = 'none';
    document.getElementById('auth-section').style.display = 'flex';
    document.getElementById('app-dashboard').style.display = 'none';
}

function showAuthenticatedUI() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('app-dashboard').style.display = 'flex';
    document.getElementById('nav-user-panel').style.display = 'flex';

    // Navbar info
    document.getElementById('nav-user-name').textContent = currentUser.name;
    document.getElementById('nav-user-role').textContent = currentUser.role;

    // Sidebar profile info
    document.getElementById('sidebar-profile-name').textContent = currentUser.name;
    if (currentUser.role === 'STUDENT') {
        document.getElementById('sidebar-profile-sub').textContent = `${currentUser.studentId} • ${currentUser.department}`;
        document.getElementById('student-menu').style.display = 'block';
        document.getElementById('admin-menu').style.display = 'none';
        switchTab('student-dashboard');
    } else {
        document.getElementById('sidebar-profile-sub').textContent = `College Admin • ${currentUser.department}`;
        document.getElementById('student-menu').style.display = 'none';
        document.getElementById('admin-menu').style.display = 'block';
        switchTab('admin-dashboard');
    }

    loadCategories();
    fetchNotifications();
}

function switchTab(viewId) {
    // Update sidebar active buttons
    document.querySelectorAll('.sidebar-item').forEach(btn => btn.classList.remove('active'));

    const activeBtn = document.querySelector(`.sidebar-item[onclick*="${viewId}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    // Hide all views
    document.querySelectorAll('.content-view').forEach(v => v.classList.remove('active-view'));

    // Show target view
    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) targetView.classList.add('active-view');

    // Trigger view specific loaders
    if (viewId === 'student-dashboard') {
        loadStudentDashboard();
    } else if (viewId === 'submit-complaint') {
        initSubmitComplaintForm();
    } else if (viewId === 'my-complaints') {
        loadMyComplaints();
    } else if (viewId === 'admin-dashboard') {
        loadAdminDashboard();
    } else if (viewId === 'admin-all-complaints') {
        loadAllAdminComplaints();
    } else if (viewId === 'admin-categories') {
        renderCategoriesGrid();
    } else if (viewId === 'notifications-page') {
        loadNotificationsPage();
    }
}

// ================= CATEGORIES & ISSUES =================
async function loadCategories() {
    try {
        const res = await apiCall('/categories');
        if (res.success) {
            loadedCategories = res.data;
            populateCategoryFilterDropdown();
        }
    } catch (e) {
        console.error('Failed to load categories', e);
    }
}

function populateCategoryFilterDropdown() {
    const filterSelect = document.getElementById('adm-filter-category');
    if (!filterSelect) return;

    filterSelect.innerHTML = '<option value="">All Categories</option>';
    loadedCategories.forEach(cat => {
        filterSelect.innerHTML += `<option value="${cat.id}">${cat.categoryName}</option>`;
    });
}

function initSubmitComplaintForm() {
    document.getElementById('cmp-student-name').value = currentUser.name;
    document.getElementById('cmp-student-id').value = currentUser.studentId;
    document.getElementById('cmp-student-dept').value = currentUser.department;
    document.getElementById('cmp-student-year').value = `${currentUser.year} Year`;
    document.getElementById('cmp-date').value = new Date().toLocaleString();

    const catSelect = document.getElementById('cmp-category-select');
    catSelect.innerHTML = '<option value="" disabled selected>-- Select Complaint Category --</option>';

    loadedCategories.forEach(cat => {
        catSelect.innerHTML += `<option value="${cat.id}">${cat.categoryName}</option>`;
    });

    document.getElementById('cmp-issue-select').innerHTML = '<option value="" disabled selected>-- Select Category First --</option>';
    document.getElementById('cmp-issue-select').disabled = true;
    document.getElementById('cmp-description').value = '';
}

function onCategorySelectChange() {
    const catId = parseInt(document.getElementById('cmp-category-select').value);
    const issueSelect = document.getElementById('cmp-issue-select');

    const selectedCat = loadedCategories.find(c => c.id === catId);
    if (selectedCat && selectedCat.issues && selectedCat.issues.length > 0) {
        issueSelect.innerHTML = '<option value="" disabled selected>-- Select Specific Issue --</option>';
        selectedCat.issues.forEach(issue => {
            issueSelect.innerHTML += `<option value="${issue.id}">${issue.issueName}</option>`;
        });
        issueSelect.disabled = false;
    } else {
        issueSelect.innerHTML = '<option value="" disabled selected>No specific issues available</option>';
        issueSelect.disabled = true;
    }
}

// ================= STUDENT COMPLAINT SUBMISSION =================
async function handleSubmitComplaint(e) {
    e.preventDefault();
    const categoryId = parseInt(document.getElementById('cmp-category-select').value);
    const issueId = parseInt(document.getElementById('cmp-issue-select').value);
    const description = document.getElementById('cmp-description').value.trim();

    if (!categoryId || !issueId || !description) {
        showToast('Please fill in all required complaint details', 'warning');
        return;
    }

    try {
        const res = await apiCall('/complaints', 'POST', { categoryId, issueId, description });
        if (res.success) {
            showToast(`Complaint Submitted Successfully! Complaint ID: ${res.data.complaintId}`, 'success');
            switchTab('my-complaints');
        }
    } catch (err) {
        showToast(err.message || 'Failed to submit complaint', 'danger');
    }
}

// ================= STUDENT DASHBOARD =================
async function loadStudentDashboard() {
    try {
        const statsRes = await apiCall('/complaints/stats');
        if (statsRes.success) {
            const s = statsRes.data;
            document.getElementById('stu-stat-total').textContent = s.totalComplaints;
            document.getElementById('stu-stat-pending').textContent = s.pendingComplaints;
            document.getElementById('stu-stat-progress').textContent = s.inProgressComplaints;
            document.getElementById('stu-stat-solved').textContent = s.solvedComplaints;
            document.getElementById('stu-stat-rejected').textContent = s.rejectedComplaints;
        }

        const compRes = await apiCall('/complaints/my-complaints');
        if (compRes.success) {
            const tbody = document.getElementById('stu-recent-table-body');
            const recent = compRes.data.slice(0, 5);

            if (recent.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No complaints submitted yet.</td></tr>';
                return;
            }

            tbody.innerHTML = recent.map(c => renderComplaintTableRow(c)).join('');
        }
    } catch (err) {
        console.error('Failed to load student dashboard', err);
    }
}

async function loadMyComplaints() {
    try {
        const res = await apiCall('/complaints/my-complaints');
        if (res.success) {
            const tbody = document.getElementById('my-complaints-table-body');
            if (res.data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">You have not submitted any complaints yet.</td></tr>';
                return;
            }
            tbody.innerHTML = res.data.map(c => renderComplaintTableRow(c, true)).join('');
        }
    } catch (err) {
        showToast('Failed to load complaints', 'danger');
    }
}

// ================= ADMIN DASHBOARD & MANAGEMENT =================
async function loadAdminDashboard() {
    try {
        const statsRes = await apiCall('/admin/stats');
        if (statsRes.success) {
            const s = statsRes.data;
            document.getElementById('adm-stat-total').textContent = s.totalComplaints;
            document.getElementById('adm-stat-new').textContent = s.newComplaints;
            document.getElementById('adm-stat-pending').textContent = s.pendingComplaints;
            document.getElementById('adm-stat-progress').textContent = s.inProgressComplaints;
            document.getElementById('adm-stat-solved').textContent = s.solvedComplaints;
            document.getElementById('adm-stat-rejected').textContent = s.rejectedComplaints;
        }

        const compRes = await apiCall('/admin/complaints');
        if (compRes.success) {
            allAdminComplaints = compRes.data;
            const tbody = document.getElementById('adm-recent-table-body');
            const recent = allAdminComplaints.slice(0, 5);

            if (recent.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No complaints received yet.</td></tr>';
                return;
            }

            tbody.innerHTML = recent.map(c => renderAdminComplaintTableRow(c)).join('');
        }
    } catch (err) {
        console.error('Failed to load admin dashboard', err);
    }
}

async function loadAllAdminComplaints() {
    try {
        const res = await apiCall('/admin/complaints');
        if (res.success) {
            allAdminComplaints = res.data;
            filterAdminComplaints();
        }
    } catch (err) {
        showToast('Failed to load admin complaints', 'danger');
    }
}

function filterAdminComplaints() {
    const search = document.getElementById('adm-search-input').value.toLowerCase().trim();
    const categoryId = document.getElementById('adm-filter-category').value;
    const status = document.getElementById('adm-filter-status').value;

    let filtered = allAdminComplaints.filter(c => {
        const matchSearch = !search ||
            c.complaintId.toLowerCase().includes(search) ||
            c.studentName.toLowerCase().includes(search) ||
            c.studentId.toLowerCase().includes(search);

        const matchCategory = !categoryId || c.categoryId == categoryId;
        const matchStatus = !status || c.status === status;

        return matchSearch && matchCategory && matchStatus;
    });

    const tbody = document.getElementById('admin-all-table-body');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No matching complaints found.</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(c => renderAdminComplaintTableRow(c)).join('');
}

function resetAdminFilters() {
    document.getElementById('adm-search-input').value = '';
    document.getElementById('adm-filter-category').value = '';
    document.getElementById('adm-filter-status').value = '';
    filterAdminComplaints();
}

// ================= RENDER TABLE ROWS =================
function renderComplaintTableRow(c, showAdminResponse = false) {
    const formattedDate = new Date(c.createdAt).toLocaleDateString() + ' ' + new Date(c.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const badgeClass = `badge badge-${c.status.toLowerCase()}`;
    
    return `
        <tr>
            <td><strong>${c.complaintId}</strong></td>
            <td>${escapeHtml(c.categoryName)}</td>
            <td>${escapeHtml(c.issueName)}</td>
            <td>${formattedDate}</td>
            <td><span class="${badgeClass}"><i class="fa-solid fa-circle"></i> ${c.statusDisplayName}</span></td>
            ${showAdminResponse ? `<td>${c.adminResponse ? escapeHtml(c.adminResponse) : '<span class="text-muted">None</span>'}</td>` : ''}
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewComplaintDetails(${c.id})">
                    <i class="fa-solid fa-eye"></i> View
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="openDeleteConfirmModal(${c.id}, '${c.complaintId}')">
                    <i class="fa-solid fa-trash"></i> Delete
                </button>
            </td>
        </tr>
    `;
}

function renderAdminComplaintTableRow(c) {
    const formattedDate = new Date(c.createdAt).toLocaleDateString() + ' ' + new Date(c.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const badgeClass = `badge badge-${c.status.toLowerCase()}`;

    return `
        <tr>
            <td><strong>${c.complaintId}</strong></td>
            <td>
                <div><strong>${escapeHtml(c.studentName)}</strong></div>
                <div class="text-muted small">${escapeHtml(c.studentId)} • ${escapeHtml(c.department)}</div>
            </td>
            <td>${escapeHtml(c.categoryName)}</td>
            <td>${escapeHtml(c.issueName)}</td>
            <td>${formattedDate}</td>
            <td><span class="${badgeClass}"><i class="fa-solid fa-circle"></i> ${c.statusDisplayName}</span></td>
            <td>
                <div class="btn-group gap-1">
                    <button class="btn btn-sm btn-outline-primary" onclick="viewComplaintDetails(${c.id})" title="View Details">
                        <i class="fa-solid fa-eye"></i> View
                    </button>
                    <button class="btn btn-sm btn-warning text-dark font-weight-bold" onclick="openQuickUpdateModal(${c.id})" title="Update Status">
                        <i class="fa-solid fa-pen-to-square"></i> Update Status
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="openDeleteConfirmModal(${c.id}, '${c.complaintId}')" title="Delete">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Preset helper for Complaint Details modal
function applyStatusPreset(status, defaultRemark) {
    document.getElementById('md-status-select').value = status;
    const currentRemark = document.getElementById('md-response-input').value.trim();
    if (!currentRemark) {
        document.getElementById('md-response-input').value = defaultRemark;
    }
}

// Presets for Quick Update modal
function applyQuickUpdatePreset(status, defaultRemark) {
    document.getElementById('quick-status-select').value = status;
    const currentRemark = document.getElementById('quick-response-input').value.trim();
    if (!currentRemark) {
        document.getElementById('quick-response-input').value = defaultRemark;
    }
}

// Quick Update Modal handler
async function openQuickUpdateModal(id) {
    activeDetailComplaintId = id;
    try {
        const res = await apiCall(`/complaints/${id}`);
        if (res.success) {
            const c = res.data;
            document.getElementById('quick-update-code').textContent = c.complaintId;
            document.getElementById('quick-update-student').textContent = `${c.studentName} (${c.studentId})`;
            document.getElementById('quick-update-issue').textContent = `${c.categoryName} > ${c.issueName}`;
            
            const badgeClass = `badge badge-${c.status.toLowerCase()}`;
            document.getElementById('quick-update-status-badge').innerHTML = `<span class="${badgeClass}">${c.statusDisplayName}</span>`;
            
            document.getElementById('quick-status-select').value = c.status;
            document.getElementById('quick-response-input').value = c.adminResponse || '';

            openModal('modal-update-status');
        }
    } catch (err) {
        showToast(err.message || 'Could not load complaint details', 'danger');
    }
}

async function submitQuickStatusUpdate() {
    if (!activeDetailComplaintId) return;

    const status = document.getElementById('quick-status-select').value;
    const adminResponse = document.getElementById('quick-response-input').value.trim();

    try {
        const res = await apiCall(`/admin/complaints/${activeDetailComplaintId}/status`, 'PUT', {
            status,
            adminResponse
        });

        if (res.success) {
            showToast(`Status updated to '${res.data.statusDisplayName}' & student notified!`, 'success');
            closeModal('modal-update-status');

            if (currentUser.role === 'ADMIN') {
                loadAdminDashboard();
                loadAllAdminComplaints();
            } else {
                loadStudentDashboard();
                loadMyComplaints();
            }
        }
    } catch (err) {
        showToast(err.message || 'Failed to update complaint status', 'danger');
    }
}

// ================= COMPLAINT DETAILS & STATUS UPDATE =================
async function viewComplaintDetails(id) {
    activeDetailComplaintId = id;
    try {
        const res = await apiCall(`/complaints/${id}`);
        if (res.success) {
            const c = res.data;

            document.getElementById('md-complaint-id').textContent = c.complaintId;
            document.getElementById('md-student-name').textContent = c.studentName;
            document.getElementById('md-student-id').textContent = c.studentId;
            document.getElementById('md-student-dept').textContent = c.department;
            document.getElementById('md-student-year').textContent = `${c.year} Year`;
            document.getElementById('md-student-email').textContent = c.studentEmail;

            document.getElementById('md-category').textContent = c.categoryName;
            document.getElementById('md-issue').textContent = c.issueName;
            document.getElementById('md-date').textContent = new Date(c.createdAt).toLocaleString();
            
            const badgeClass = `badge badge-${c.status.toLowerCase()}`;
            document.getElementById('md-status-badge').innerHTML = `<span class="${badgeClass}">${c.statusDisplayName}</span>`;
            document.getElementById('md-description').textContent = c.description;

            document.getElementById('md-admin-response-text').textContent = c.adminResponse || 'No administrative remark added yet.';

            // Admin panel display
            const adminPanel = document.getElementById('md-admin-update-panel');
            if (currentUser.role === 'ADMIN') {
                adminPanel.style.display = 'block';
                document.getElementById('md-status-select').value = c.status;
                document.getElementById('md-response-input').value = c.adminResponse || '';
            } else {
                adminPanel.style.display = 'none';
            }

            // Fetch history timeline
            loadComplaintHistoryTimeline(id);

            openModal('modal-complaint-details');
        }
    } catch (err) {
        showToast(err.message || 'Could not load complaint details', 'danger');
    }
}

async function loadComplaintHistoryTimeline(complaintId) {
    try {
        const res = await apiCall(`/complaints/${complaintId}/history`);
        const timeline = document.getElementById('md-timeline-container');

        if (res.success && res.data.length > 0) {
            timeline.innerHTML = res.data.map(h => `
                <div class="timeline-item">
                    <div class="timeline-content">
                        <div class="timeline-header">
                            <span>Status changed: <strong>${h.oldStatusDisplayName}</strong> &rarr; <strong>${h.newStatusDisplayName}</strong></span>
                            <span class="timeline-time">${new Date(h.updatedAt).toLocaleString()}</span>
                        </div>
                        <div>Updated by: <strong>${escapeHtml(h.updatedBy)}</strong></div>
                        ${h.response ? `<div class="mt-1 text-muted"><em>"${escapeHtml(h.response)}"</em></div>` : ''}
                    </div>
                </div>
            `).join('');
        } else {
            timeline.innerHTML = '<p class="text-muted small py-2">No previous status updates recorded.</p>';
        }
    } catch (e) {
        console.error('Failed to load history timeline', e);
    }
}

async function submitAdminUpdate() {
    if (!activeDetailComplaintId) return;

    const status = document.getElementById('md-status-select').value;
    const adminResponse = document.getElementById('md-response-input').value.trim();

    try {
        const res = await apiCall(`/admin/complaints/${activeDetailComplaintId}/status`, 'PUT', {
            status,
            adminResponse
        });

        if (res.success) {
            showToast('Complaint status updated and student notified successfully!', 'success');
            closeModal('modal-complaint-details');

            if (currentUser.role === 'ADMIN') {
                loadAdminDashboard();
                loadAllAdminComplaints();
            } else {
                loadStudentDashboard();
                loadMyComplaints();
            }
        }
    } catch (err) {
        showToast(err.message || 'Failed to update complaint status', 'danger');
    }
}

// ================= DELETE COMPLAINT LOGIC =================
function openDeleteConfirmModal(id, complaintCode) {
    activeDeleteTargetId = id;
    document.getElementById('delete-target-id').textContent = complaintCode || `CMP${id}`;
    openModal('modal-delete-confirm');
}

function triggerDeleteFromModal() {
    if (activeDetailComplaintId) {
        const code = document.getElementById('md-complaint-id').textContent;
        closeModal('modal-complaint-details');
        openDeleteConfirmModal(activeDetailComplaintId, code);
    }
}

async function executeDeleteComplaint() {
    if (!activeDeleteTargetId) return;

    try {
        const res = await apiCall(`/complaints/${activeDeleteTargetId}`, 'DELETE');
        if (res.success) {
            showToast('Complaint deleted successfully.', 'success');
            closeModal('modal-delete-confirm');

            if (currentUser.role === 'ADMIN') {
                loadAdminDashboard();
                loadAllAdminComplaints();
            } else {
                loadStudentDashboard();
                loadMyComplaints();
            }
        }
    } catch (err) {
        showToast(err.message || 'Failed to delete complaint', 'danger');
    }
}

// ================= ADMIN CATEGORY MANAGEMENT =================
function renderCategoriesGrid() {
    const container = document.getElementById('categories-container');
    if (!container) return;

    if (loadedCategories.length === 0) {
        container.innerHTML = '<p class="text-muted">No categories available.</p>';
        return;
    }

    container.innerHTML = loadedCategories.map(cat => `
        <div class="category-card">
            <div class="category-card-header">
                <h4><i class="fa-solid fa-folder"></i> ${escapeHtml(cat.categoryName)}</h4>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${cat.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
            <ul class="issue-list mb-3">
                ${cat.issues && cat.issues.length > 0
                    ? cat.issues.map(iss => `
                        <li class="issue-item">
                            <span>${escapeHtml(iss.issueName)}</span>
                            <button class="btn btn-sm text-danger border-0" onclick="deleteIssue(${iss.id})">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </li>
                    `).join('')
                    : '<li class="text-muted small">No specific issues added</li>'
                }
            </ul>
            <button class="btn btn-sm btn-outline-primary btn-block" onclick="openAddIssueModal(${cat.id}, '${escapeHtml(cat.categoryName)}')">
                <i class="fa-solid fa-plus"></i> Add Specific Issue
            </button>
        </div>
    `).join('');
}

function openAddCategoryModal() {
    document.getElementById('new-cat-name').value = '';
    openModal('modal-add-category');
}

async function submitAddCategory() {
    const categoryName = document.getElementById('new-cat-name').value.trim();
    if (!categoryName) return;

    try {
        const res = await apiCall('/admin/categories', 'POST', { categoryName });
        if (res.success) {
            showToast('New category added successfully', 'success');
            closeModal('modal-add-category');
            await loadCategories();
            renderCategoriesGrid();
        }
    } catch (err) {
        showToast(err.message || 'Failed to add category', 'danger');
    }
}

async function deleteCategory(id) {
    if (!confirm('Are you sure you want to delete this category and all its issues?')) return;
    try {
        const res = await apiCall(`/admin/categories/${id}`, 'DELETE');
        if (res.success) {
            showToast('Category deleted', 'success');
            await loadCategories();
            renderCategoriesGrid();
        }
    } catch (err) {
        showToast(err.message || 'Failed to delete category', 'danger');
    }
}

function openAddIssueModal(catId, catName) {
    document.getElementById('add-issue-cat-id').value = catId;
    document.getElementById('add-issue-cat-title').textContent = catName;
    document.getElementById('new-issue-name').value = '';
    openModal('modal-add-issue');
}

async function submitAddIssue() {
    const categoryId = parseInt(document.getElementById('add-issue-cat-id').value);
    const issueName = document.getElementById('new-issue-name').value.trim();
    if (!issueName) return;

    try {
        const res = await apiCall('/admin/issues', 'POST', { categoryId, issueName });
        if (res.success) {
            showToast('Issue added successfully', 'success');
            closeModal('modal-add-issue');
            await loadCategories();
            renderCategoriesGrid();
        }
    } catch (err) {
        showToast(err.message || 'Failed to add issue', 'danger');
    }
}

async function deleteIssue(id) {
    if (!confirm('Are you sure you want to delete this issue?')) return;
    try {
        const res = await apiCall(`/admin/issues/${id}`, 'DELETE');
        if (res.success) {
            showToast('Issue deleted', 'success');
            await loadCategories();
            renderCategoriesGrid();
        }
    } catch (err) {
        showToast(err.message || 'Failed to delete issue', 'danger');
    }
}

// ================= NOTIFICATIONS LOGIC =================
async function fetchNotifications() {
    if (!currentUser) return;
    try {
        const res = await apiCall('/notifications/unread-count');
        if (res.success) {
            const count = res.data;
            document.getElementById('unread-count-badge').textContent = count;
            document.getElementById('sidebar-notif-count').textContent = count;
            document.getElementById('sidebar-admin-notif-count').textContent = count;
        }
    } catch (e) {
        console.error('Failed to fetch unread count', e);
    }
}

async function loadNotificationsPage() {
    try {
        const res = await apiCall('/notifications');
        const list = document.getElementById('notifications-list-container');

        if (res.success && res.data.length > 0) {
            list.innerHTML = res.data.map(n => `
                <div class="notif-item ${!n.isRead ? 'unread' : ''}">
                    <div class="notif-content">
                        <div class="notif-text">${escapeHtml(n.message)}</div>
                        <div class="notif-time"><i class="fa-regular fa-clock"></i> ${new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                    ${!n.isRead ? `
                        <button class="btn btn-sm btn-outline-primary" onclick="markNotificationRead(${n.id})">
                            <i class="fa-solid fa-check"></i> Mark Read
                        </button>
                    ` : ''}
                </div>
            `).join('');
        } else {
            list.innerHTML = '<div class="p-4 text-center text-muted">No notifications available.</div>';
        }
    } catch (err) {
        showToast('Failed to load notifications', 'danger');
    }
}

async function markNotificationRead(id) {
    try {
        const res = await apiCall(`/notifications/${id}/read`, 'PUT');
        if (res.success) {
            fetchNotifications();
            loadNotificationsPage();
        }
    } catch (e) {
        console.error(e);
    }
}

async function markAllNotificationsRead() {
    try {
        const res = await apiCall('/notifications/read-all', 'PUT');
        if (res.success) {
            showToast('All notifications marked as read', 'info');
            fetchNotifications();
            loadNotificationsPage();
        }
    } catch (e) {
        showToast('Failed to mark all as read', 'danger');
    }
}

// ================= MODAL & TOAST UTILITIES =================
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'danger') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <div>${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[m];
    });
}
