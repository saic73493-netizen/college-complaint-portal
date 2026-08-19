// Vercel Serverless Function for Multi-Device Real-Time Cloud Sync (CommonJS)
let globalState = {
    categories: [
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
    ],
    users: [
        { id: 1, email: 'admin@college.edu', password: 'admin123', name: 'System Administrator', role: 'ADMIN', studentId: 'ADM001', department: 'Administration', year: 'N/A' },
        { id: 2, email: 'student@college.edu', password: 'student123', name: 'Alex Rivers', role: 'STUDENT', studentId: 'STU2024001', department: 'Computer Science', year: '3rd' }
    ],
    complaints: [
        {
            id: 1001,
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
            id: 1002,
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
        }
    ],
    notifications: [
        { id: 1, userEmail: 'student@college.edu', message: 'Your complaint CMP-1002 is now IN_PROGRESS.', isRead: false, createdAt: new Date().toISOString() }
    ],
    history: {
        1001: [
            { id: 1, complaintId: 1001, oldStatusDisplayName: 'Submitted', newStatusDisplayName: 'Pending Review', updatedBy: 'Alex Rivers', response: 'Complaint logged in portal', updatedAt: new Date(Date.now() - 86400000 * 2).toISOString() }
        ],
        1002: [
            { id: 1, complaintId: 1002, oldStatusDisplayName: 'Submitted', newStatusDisplayName: 'Pending Review', updatedBy: 'Alex Rivers', response: 'Complaint logged', updatedAt: new Date(Date.now() - 86400000 * 4).toISOString() },
            { id: 2, complaintId: 1002, oldStatusDisplayName: 'Pending Review', newStatusDisplayName: 'In Progress', updatedBy: 'Admin', response: 'Plumber dispatched for inspection.', updatedAt: new Date(Date.now() - 86400000 * 2).toISOString() }
        ]
    }
};

module.exports = function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method === 'POST' || req.method === 'PUT') {
        try {
            const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
            if (body && typeof body === 'object') {
                if (body.users && Array.isArray(body.users)) globalState.users = body.users;
                if (body.categories && Array.isArray(body.categories)) globalState.categories = body.categories;
                if (body.complaints && Array.isArray(body.complaints)) {
                    body.complaints.forEach((c, idx) => {
                        if (!c.id && c.complaintId) c.id = c.complaintId;
                        if (!c.complaintId && c.id) c.complaintId = c.id;
                    });
                    globalState.complaints = body.complaints;
                }
                if (body.notifications && Array.isArray(body.notifications)) globalState.notifications = body.notifications;
                if (body.history) globalState.history = body.history;
            }
        } catch (e) {
            console.error('Error updating sync state:', e);
        }
        return res.status(200).json({ success: true, data: globalState });
    }

    if (globalState.complaints && Array.isArray(globalState.complaints)) {
        globalState.complaints.forEach((c, idx) => {
            if (!c.id && c.complaintId) c.id = c.complaintId;
            if (!c.complaintId && c.id) c.complaintId = c.id;
        });
    }

    return res.status(200).json({ success: true, data: globalState });
};
