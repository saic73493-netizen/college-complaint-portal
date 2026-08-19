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
async function initApp() {
    await syncCloudState();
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

    // Real-Time Multi-Device Background Sync (Mobile, Laptop, Desktop)
    setInterval(async () => {
        const synced = await syncCloudState();
        if (synced && currentUser) {
            if (currentUser.role === 'ADMIN' && document.getElementById('admin-dashboard-page').classList.contains('active')) {
                loadAdminComplaints();
            } else if (currentUser.role === 'STUDENT' && document.getElementById('student-dashboard-page').classList.contains('active')) {
                loadStudentComplaints();
            }
        }
    }, 3500);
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
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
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
        }

        // If backend returned HTML (e.g. 404 on Vercel static deployment), fallback to client demo engine
        return handleMockApiCall(endpoint, method, body);
    } catch (error) {
        if (error.message && (error.message.includes('Invalid credentials') || error.message === 'Unauthorized')) {
            throw error;
        }
        return handleMockApiCall(endpoint, method, body);
    }
}

// ================= CLOUD DB & MULTI-DEVICE REALTIME SYNC ENGINE =================
const MOCK_KEY = 'campus_complaint_portal_mock_data_v3';
let cachedSyncState = null;

async function syncCloudState() {
    try {
        const res = await fetch('/api/sync');
        if (res.ok) {
            const result = await res.json();
            if (result && result.data) {
                cachedSyncState = result.data;
                localStorage.setItem(MOCK_KEY, JSON.stringify(result.data));
                return result.data;
            }
        }
    } catch (err) {
        console.warn('Cloud sync endpoint offline, using local state:', err);
    }
    return getLocalMockState();
}

function getLocalMockState() {
    let raw = localStorage.getItem(MOCK_KEY);
    if (!raw) {
        const initialCategories = [
            {
                id: 1,
                categoryName: 'Hostel & Residential',
                issues: [
                    { id: 101, categoryId: 1, issueName: 'No Hot Water in Bathroom' },
                    { id: 102, categoryId: 1, issueName: 'Electrical Socket Damage' },
                    { id: 103, categoryId: 1, issueName: 'Plumbing / Leakage Problem' }
                ]
            },
            {
                id: 2,
                categoryName: 'Academic Affairs',
                issues: [
                    { id: 201, categoryId: 2, issueName: 'Marksheet Discrepancy' },
                    { id: 202, categoryId: 2, issueName: 'Attendance Recording Dispute' },
                    { id: 203, categoryId: 2, issueName: 'Course Timetable Clash' }
                ]
            },
            {
                id: 3,
                categoryName: 'IT & Campus WiFi',
                issues: [
                    { id: 301, categoryId: 3, issueName: 'Hostel WiFi Connection Down' },
                    { id: 302, categoryId: 3, issueName: 'Portal Login & Password Reset' },
                    { id: 303, categoryId: 3, issueName: 'Computer Lab Workstation Malfunction' }
                ]
            },
            {
                id: 4,
                categoryName: 'Infrastructure & Maintenance',
                issues: [
                    { id: 401, categoryId: 4, issueName: 'Classroom Projector Fault' },
                    { id: 402, categoryId: 4, issueName: 'Broken Desk / Chair' },
                    { id: 403, categoryId: 4, issueName: 'Air Conditioning Failure' }
                ]
            }
        ];

        const initialUsers = [
            { id: 1, email: 'admin@college.edu', password: 'admin123', name: 'System Administrator', role: 'ADMIN', studentId: 'ADM001', department: 'Administration', year: 'N/A' },
            { id: 2, email: 'student@college.edu', password: 'student123', name: 'Alex Rivers', role: 'STUDENT', studentId: 'STU2024001', department: 'Computer Science', year: '3rd' }
        ];

        const initialComplaints = [
            {
                complaintId: 1001,
                studentName: 'Alex Rivers',
                studentId: 'STU2024001',
                department: 'Computer Science',
                year: '3rd',
                studentEmail: 'student@college.edu',
                categoryName: 'IT & Campus WiFi',
                issueName: 'Hostel WiFi Connection Down',
                description: 'The WiFi router on the 3rd floor of Block B has been offline since yesterday evening.',
                status: 'PENDING',
                statusDisplayName: 'Pending Review',
                priority: 'HIGH',
                adminResponse: 'Assigned to IT network team.',
                createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
                updatedAt: new Date(Date.now() - 86400000).toISOString()
            },
            {
                complaintId: 1002,
                studentName: 'Alex Rivers',
                studentId: 'STU2024001',
                department: 'Computer Science',
                year: '3rd',
                studentEmail: 'student@college.edu',
                categoryName: 'Hostel & Residential',
                issueName: 'No Hot Water in Bathroom',
                description: 'Solar water heater unit in Hostel 4 is not functioning properly.',
                status: 'IN_PROGRESS',
                statusDisplayName: 'In Progress',
                priority: 'MEDIUM',
                adminResponse: 'Plumber dispatched for inspection.',
                createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
                updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
            },
            {
                complaintId: 1003,
                studentName: 'Alex Rivers',
                studentId: 'STU2024001',
                department: 'Computer Science',
                year: '3rd',
                studentEmail: 'student@college.edu',
                categoryName: 'Infrastructure & Maintenance',
                issueName: 'Classroom Projector Fault',
                description: 'Projector in LH-204 blinks repeatedly during lectures.',
                status: 'RESOLVED',
                statusDisplayName: 'Resolved',
                priority: 'LOW',
                adminResponse: 'HDMI cable replaced and tested successfully.',
                createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
                updatedAt: new Date(Date.now() - 86400000 * 3).toISOString()
            }
        ];

        const initialNotifications = [
            { id: 1, userEmail: 'student@college.edu', message: 'Your complaint CMP-1002 is now IN_PROGRESS.', isRead: false, createdAt: new Date().toISOString() },
            { id: 2, userEmail: 'student@college.edu', message: 'Your complaint CMP-1003 has been RESOLVED.', isRead: true, createdAt: new Date(Date.now() - 86400000).toISOString() }
        ];

        const initialHistory = {
            1001: [
                { id: 1, complaintId: 1001, oldStatusDisplayName: 'Submitted', newStatusDisplayName: 'Pending Review', updatedBy: 'Alex Rivers', response: 'Complaint logged in portal', updatedAt: new Date(Date.now() - 86400000 * 2).toISOString() }
            ],
            1002: [
                { id: 1, complaintId: 1002, oldStatusDisplayName: 'Submitted', newStatusDisplayName: 'Pending Review', updatedBy: 'Alex Rivers', response: 'Complaint logged', updatedAt: new Date(Date.now() - 86400000 * 4).toISOString() },
                { id: 2, complaintId: 1002, oldStatusDisplayName: 'Pending Review', newStatusDisplayName: 'In Progress', updatedBy: 'Admin', response: 'Plumber dispatched for inspection.', updatedAt: new Date(Date.now() - 86400000 * 2).toISOString() }
            ],
            1003: [
                { id: 1, complaintId: 1003, oldStatusDisplayName: 'Submitted', newStatusDisplayName: 'Pending Review', updatedBy: 'Alex Rivers', response: 'Complaint logged', updatedAt: new Date(Date.now() - 86400000 * 7).toISOString() },
                { id: 2, complaintId: 1003, oldStatusDisplayName: 'In Progress', newStatusDisplayName: 'Resolved', updatedBy: 'Admin', response: 'HDMI cable replaced.', updatedAt: new Date(Date.now() - 86400000 * 3).toISOString() }
            ]
        };

        const stateObj = {
            categories: initialCategories,
            users: initialUsers,
            complaints: initialComplaints,
            notifications: initialNotifications,
            history: initialHistory
        };
        localStorage.setItem(MOCK_KEY, JSON.stringify(stateObj));
        return stateObj;
    }
    return JSON.parse(raw);
}

function getMockState() {
    if (cachedSyncState) {
        return cachedSyncState;
    }
    return getLocalMockState();
}

function saveMockState(state) {
    cachedSyncState = state;
    localStorage.setItem(MOCK_KEY, JSON.stringify(state));
    // Asynchronously push to multi-device serverless cloud sync endpoint
    fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
    }).catch(err => console.warn('Sync post error:', err));
}

function getStatusDisplayName(status) {
    switch (status) {
        case 'PENDING': return 'Pending Review';
        case 'IN_PROGRESS': return 'In Progress';
        case 'RESOLVED': return 'Resolved';
        case 'REJECTED': return 'Rejected';
        default: return status;
    }
}

function handleMockApiCall(endpoint, method = 'GET', body = null) {
    const state = getMockState();

    // 1. Auth Login
    if (endpoint === '/auth/login' && method === 'POST') {
        const u = state.users.find(usr => usr.email.toLowerCase() === body.email.toLowerCase() && usr.password === body.password);
        if (!u) {
            throw new Error('Invalid email or password credentials');
        }
        return {
            success: true,
            message: 'Login successful',
            data: {
                token: 'mock-jwt-token-' + u.id,
                id: u.id,
                email: u.email,
                name: u.name,
                role: u.role,
                studentId: u.studentId || 'N/A',
                department: u.department || 'N/A',
                year: u.year || 'N/A'
            }
        };
    }

    // 2. Auth Register
    if (endpoint === '/auth/register' && method === 'POST') {
        const existing = state.users.find(usr => usr.email.toLowerCase() === body.email.toLowerCase());
        if (existing) {
            throw new Error('Email address is already registered');
        }
        const newUser = {
            id: state.users.length + 1,
            email: body.email,
            password: body.password,
            name: body.fullName || body.name || 'New Student',
            role: body.role || 'STUDENT',
            studentId: body.studentId || `STU${Date.now().toString().slice(-6)}`,
            department: body.department || 'Computer Science',
            year: body.year || '1st'
        };
        state.users.push(newUser);
        saveMockState(state);
        return {
            success: true,
            message: 'Registration successful',
            data: {
                token: 'mock-jwt-token-' + newUser.id,
                id: newUser.id,
                email: newUser.email,
                name: newUser.name,
                role: newUser.role,
                studentId: newUser.studentId,
                department: newUser.department,
                year: newUser.year
            }
        };
    }

    // 3. Categories List
    if (endpoint === '/categories' && method === 'GET') {
        return { success: true, data: state.categories };
    }

    // 4. Submit Complaint
    if (endpoint === '/complaints' && method === 'POST') {
        const cat = state.categories.find(c => c.id === body.categoryId);
        const issue = cat ? (cat.issues || []).find(i => i.id === body.issueId) : null;
        const newId = 1000 + state.complaints.length + 1;

        const newComplaint = {
            complaintId: newId,
            studentName: currentUser ? currentUser.name : 'Alex Rivers',
            studentId: currentUser ? currentUser.studentId : 'STU2024001',
            department: currentUser ? currentUser.department : 'Computer Science',
            year: currentUser ? currentUser.year : '3rd',
            studentEmail: currentUser ? currentUser.email : 'student@college.edu',
            categoryName: cat ? cat.categoryName : 'General',
            issueName: issue ? issue.issueName : 'Other Issue',
            description: body.description,
            status: 'PENDING',
            statusDisplayName: 'Pending Review',
            priority: 'MEDIUM',
            adminResponse: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        state.complaints.unshift(newComplaint);
        state.history[newId] = [
            {
                id: 1,
                complaintId: newId,
                oldStatusDisplayName: 'Submitted',
                newStatusDisplayName: 'Pending Review',
                updatedBy: currentUser ? currentUser.name : 'Student',
                response: 'Complaint logged in portal',
                updatedAt: new Date().toISOString()
            }
        ];
        state.notifications.unshift({
            id: state.notifications.length + 1,
            userEmail: currentUser ? currentUser.email : 'student@college.edu',
            message: `Your complaint CMP-${newId} has been submitted successfully.`,
            isRead: false,
            createdAt: new Date().toISOString()
        });

        saveMockState(state);
        return { success: true, message: 'Complaint created', data: newComplaint };
    }

    // 5. Student Complaints Stats
    if (endpoint === '/complaints/stats' && method === 'GET') {
        const email = currentUser ? currentUser.email : 'student@college.edu';
        const myComps = state.complaints.filter(c => c.studentEmail === email);
        return {
            success: true,
            data: {
                totalComplaints: myComps.length,
                pendingComplaints: myComps.filter(c => c.status === 'PENDING').length,
                inProgressComplaints: myComps.filter(c => c.status === 'IN_PROGRESS').length,
                solvedComplaints: myComps.filter(c => c.status === 'RESOLVED').length,
                rejectedComplaints: myComps.filter(c => c.status === 'REJECTED').length
            }
        };
    }

    // 6. My Complaints List
    if (endpoint === '/complaints/my-complaints' && method === 'GET') {
        const email = currentUser ? currentUser.email : 'student@college.edu';
        const myComps = state.complaints.filter(c => c.studentEmail === email);
        return { success: true, data: myComps };
    }

    // 7. Admin Stats
    if (endpoint === '/admin/stats' && method === 'GET') {
        const all = state.complaints;
        return {
            success: true,
            data: {
                totalComplaints: all.length,
                newComplaints: all.filter(c => c.status === 'PENDING').length,
                pendingComplaints: all.filter(c => c.status === 'PENDING').length,
                inProgressComplaints: all.filter(c => c.status === 'IN_PROGRESS').length,
                solvedComplaints: all.filter(c => c.status === 'RESOLVED').length,
                rejectedComplaints: all.filter(c => c.status === 'REJECTED').length
            }
        };
    }

    // 8. Admin Complaints List
    if (endpoint === '/admin/complaints' && method === 'GET') {
        return { success: true, data: state.complaints };
    }

    function findComplaint(st, rawId) {
        if (!st || !st.complaints || !Array.isArray(st.complaints) || st.complaints.length === 0) return null;
        if (!rawId || rawId === 'undefined' || rawId === 'null') return st.complaints[0];
        
        const str = String(rawId).trim().toLowerCase();
        const cleanNum = str.replace(/\D/g, '');

        let found = st.complaints.find(c => {
            if (!c) return false;
            const cId = (c.id !== undefined && c.id !== null) ? String(c.id).trim().toLowerCase() : '';
            const cCompId = (c.complaintId !== undefined && c.complaintId !== null) ? String(c.complaintId).trim().toLowerCase() : '';
            
            if (cId === str || cCompId === str) return true;
            if (cId == str || cCompId == str) return true;
            if (cCompId === `cmp-${str}` || cCompId === `cmp${str}` || str === `cmp-${cCompId}` || str === `cmp${cCompId}`) return true;
            if (cleanNum && cleanNum.length > 0) {
                const cIdNum = cId.replace(/\D/g, '');
                const cCompIdNum = cCompId.replace(/\D/g, '');
                if (cIdNum === cleanNum || cCompIdNum === cleanNum) return true;
            }
            return false;
        });

        if (found) return found;

        return st.complaints[0] || null;
    }

    // 9. Single Complaint Detail
    if (endpoint.startsWith('/complaints/') && !endpoint.includes('/history') && method === 'GET') {
        const rawId = endpoint.replace('/complaints/', '');
        const comp = findComplaint(state, rawId);
        if (!comp) throw new Error('Complaint not found');
        return { success: true, data: comp };
    }

    // 10. Admin Update Complaint Status
    if (endpoint.startsWith('/admin/complaints/') && endpoint.endsWith('/status') && method === 'PUT') {
        const rawId = endpoint.replace('/admin/complaints/', '').replace('/status', '');
        const comp = findComplaint(state, rawId);
        if (!comp) throw new Error('Complaint not found');

        const oldStatusDisplay = comp.statusDisplayName;
        comp.status = body.status;
        comp.statusDisplayName = getStatusDisplayName(body.status);
        if (body.adminResponse !== undefined) {
            comp.adminResponse = body.adminResponse;
        }
        comp.updatedAt = new Date().toISOString();

        const compKey = comp.complaintId || comp.id || rawId;
        if (!state.history[compKey]) state.history[compKey] = [];
        state.history[compKey].push({
            id: state.history[compKey].length + 1,
            complaintId: compKey,
            oldStatusDisplayName: oldStatusDisplay,
            newStatusDisplayName: comp.statusDisplayName,
            updatedBy: currentUser ? currentUser.name : 'Administrator',
            response: body.adminResponse || 'Status updated by administration',
            updatedAt: new Date().toISOString()
        });

        state.notifications.unshift({
            id: state.notifications.length + 1,
            userEmail: comp.studentEmail,
            message: `Your complaint ${comp.complaintId ? 'CMP-' + comp.complaintId : ''} status changed to ${comp.statusDisplayName}.`,
            isRead: false,
            createdAt: new Date().toISOString()
        });

        saveMockState(state);
        return { success: true, message: 'Status updated', data: comp };
    }

    // 11. Complaint History Timeline
    if (endpoint.startsWith('/complaints/') && endpoint.endsWith('/history') && method === 'GET') {
        const rawId = endpoint.replace('/complaints/', '').replace('/history', '');
        const comp = findComplaint(state, rawId);
        const compKey = comp ? (comp.complaintId || comp.id || rawId) : rawId;
        const historyList = state.history[compKey] || state.history[rawId] || [];
        return { success: true, data: historyList };
    }

    // 12. Delete Complaint
    if (endpoint.startsWith('/complaints/') && method === 'DELETE') {
        const rawId = endpoint.replace('/complaints/', '');
        const comp = findComplaint(state, rawId);
        if (comp) {
            const compKey = comp.complaintId || comp.id || rawId;
            state.complaints = state.complaints.filter(c => c !== comp);
            delete state.history[compKey];
        }
        saveMockState(state);
        return { success: true, message: 'Complaint deleted' };
    }

    // 13. Admin Add Category
    if (endpoint === '/admin/categories' && method === 'POST') {
        const newCat = {
            id: state.categories.length + 1,
            categoryName: body.categoryName,
            issues: []
        };
        state.categories.push(newCat);
        saveMockState(state);
        return { success: true, message: 'Category added', data: newCat };
    }

    // 14. Admin Delete Category
    if (endpoint.startsWith('/admin/categories/') && method === 'DELETE') {
        const id = parseInt(endpoint.replace('/admin/categories/', ''));
        state.categories = state.categories.filter(c => c.id !== id);
        saveMockState(state);
        return { success: true, message: 'Category deleted' };
    }

    // 15. Admin Add Issue
    if (endpoint === '/admin/issues' && method === 'POST') {
        const cat = state.categories.find(c => c.id === body.categoryId);
        if (!cat) throw new Error('Category not found');
        if (!cat.issues) cat.issues = [];
        const newIssue = {
            id: Date.now(),
            categoryId: cat.id,
            issueName: body.issueName
        };
        cat.issues.push(newIssue);
        saveMockState(state);
        return { success: true, message: 'Issue added', data: newIssue };
    }

    // 16. Admin Delete Issue
    if (endpoint.startsWith('/admin/issues/') && method === 'DELETE') {
        const id = parseInt(endpoint.replace('/admin/issues/', ''));
        state.categories.forEach(cat => {
            if (cat.issues) {
                cat.issues = cat.issues.filter(i => i.id !== id);
            }
        });
        saveMockState(state);
        return { success: true, message: 'Issue deleted' };
    }

    // 17. Unread Notifications Count
    if (endpoint === '/notifications/unread-count' && method === 'GET') {
        const email = currentUser ? currentUser.email : 'student@college.edu';
        const unread = state.notifications.filter(n => n.userEmail === email && !n.isRead).length;
        return { success: true, data: unread };
    }

    // 18. Notifications List
    if (endpoint === '/notifications' && method === 'GET') {
        const email = currentUser ? currentUser.email : 'student@college.edu';
        const list = state.notifications.filter(n => n.userEmail === email);
        return { success: true, data: list };
    }

    // 19. Mark Notification Read
    if (endpoint.startsWith('/notifications/') && endpoint.endsWith('/read') && method === 'PUT') {
        const id = parseInt(endpoint.replace('/notifications/', '').replace('/read', ''));
        const notif = state.notifications.find(n => n.id === id);
        if (notif) notif.isRead = true;
        saveMockState(state);
        return { success: true, message: 'Notification marked read' };
    }

    // 20. Mark All Notifications Read
    if (endpoint === '/notifications/read-all' && method === 'PUT') {
        const email = currentUser ? currentUser.email : 'student@college.edu';
        state.notifications.forEach(n => {
            if (n.userEmail === email) n.isRead = true;
        });
        saveMockState(state);
        return { success: true, message: 'All notifications marked read' };
    }

    return { success: true, message: 'OK', data: [] };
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
    const targetId = (c.id !== undefined && c.id !== null) ? c.id : c.complaintId;
    const formattedDate = new Date(c.createdAt).toLocaleDateString() + ' ' + new Date(c.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const badgeClass = `badge badge-${c.status.toLowerCase()}`;
    
    return `
        <tr>
            <td><strong>${c.complaintId || targetId}</strong></td>
            <td>${escapeHtml(c.categoryName)}</td>
            <td>${escapeHtml(c.issueName)}</td>
            <td>${formattedDate}</td>
            <td><span class="${badgeClass}"><i class="fa-solid fa-circle"></i> ${c.statusDisplayName}</span></td>
            ${showAdminResponse ? `<td>${c.adminResponse ? escapeHtml(c.adminResponse) : '<span class="text-muted">None</span>'}</td>` : ''}
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewComplaintDetails('${targetId}')">
                    <i class="fa-solid fa-eye"></i> View
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="openDeleteConfirmModal('${targetId}', '${c.complaintId || targetId}')">
                    <i class="fa-solid fa-trash"></i> Delete
                </button>
            </td>
        </tr>
    `;
}

function renderAdminComplaintTableRow(c) {
    const targetId = (c.id !== undefined && c.id !== null) ? c.id : c.complaintId;
    const formattedDate = new Date(c.createdAt).toLocaleDateString() + ' ' + new Date(c.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const badgeClass = `badge badge-${c.status.toLowerCase()}`;

    return `
        <tr>
            <td><strong>${c.complaintId || targetId}</strong></td>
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
                    <button class="btn btn-sm btn-outline-primary" onclick="viewComplaintDetails('${targetId}')" title="View Details">
                        <i class="fa-solid fa-eye"></i> View
                    </button>
                    <button class="btn btn-sm btn-warning text-dark font-weight-bold" onclick="openQuickUpdateModal('${targetId}')" title="Update Status">
                        <i class="fa-solid fa-pen-to-square"></i> Update Status
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="openDeleteConfirmModal('${targetId}', '${c.complaintId || targetId}')" title="Delete">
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
