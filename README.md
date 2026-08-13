# Campus Complaint Management System 

A full-stack, enterprise-grade **Campus Complaint Management System** designed for colleges and educational institutions. Built with Java Spring Boot REST API, Spring Data JPA, Spring Security, MySQL database, and a modern responsive HTML/CSS/JavaScript web frontend.

---

## 🌟 Features

### 🎓 Student Role
* **Student Registration & Authentication**: Secure registration with Student ID, Name, Department, Year, Email, and BCrypt encrypted password.
* **Student Dashboard**: Real-time summary cards (Total Complaints, Pending, In Progress, Issue Solved, Rejected) and recent complaint history.
* **Submit Complaint**: Form with dynamic category dropdowns and dependent specific issue dropdowns. Automatically generates unique Complaint IDs (e.g., `CMP10001`, `CMP10002`).
* **Complaint Tracking & History**: Track resolution progress, view administrative remarks, and view complete status history timeline.
* **Notifications**: Receive instant notifications when admins update complaint status or add remarks.
* **Soft Delete Option**: Delete complaints from student dashboard with confirmation popup.

### 🛡️ Admin / College Office Role
* **Admin Authentication**: Pre-configured default admin access (`admin@college.edu` / `admin123`).
* **Admin Dashboard**: Comprehensive grievances overview with new complaint indicators and quick actions.
* **Search & Filter**: Search complaints by Complaint ID, Student Name, or Student ID. Filter by category and status (`PENDING`, `IN_PROGRESS`, `ISSUE_SOLVED`, `REJECTED`).
* **Status & Response Management**: Update complaint status, provide resolution remarks, and automatically notify students.
* **Complaint Categories & Issues Management**: Dynamic CRUD management of complaint categories and specific sub-issues.
* **Admin Delete**: Delete complaints from active views with database soft-delete preservation.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, Vanilla CSS3 (Glassmorphism design system), JavaScript (ES6+ REST Client), FontAwesome icons, Google Fonts.
* **Backend Framework**: Java 21, Spring Boot 3.2.x, Spring Web / REST API.
* **Database & Persistence**: MySQL Database, Spring Data JPA / Hibernate, H2 Database (development fallback).
* **Security & Auth**: Spring Security 6, JSON Web Tokens (JWT), BCrypt Password Encoder, Role-Based Access Control (RBAC).

---

## 🏗️ Architecture

```
Frontend (HTML / CSS / JS SPA)
         ↓
  Spring Web REST Controller Layer
         ↓
    Spring Security / JWT Layer
         ↓
       Service Layer
         ↓
    Repository Layer (Spring Data JPA)
         ↓
      MySQL Database
```

---

## 📊 Database Schema

```sql
CREATE DATABASE IF NOT EXISTS campus_complaint_db;
USE campus_complaint_db;

-- 1. Users Table
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    student_id VARCHAR(50) UNIQUE,
    department VARCHAR(100),
    year INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Complaint Categories Table
CREATE TABLE complaint_categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Complaint Issues Table
CREATE TABLE complaint_issues (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_id BIGINT NOT NULL,
    issue_name VARCHAR(150) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES complaint_categories(id) ON DELETE CASCADE
);

-- 4. Complaints Table
CREATE TABLE complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id VARCHAR(50) NOT NULL UNIQUE,
    student_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    issue_id BIGINT NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    admin_response TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted BOOLEAN DEFAULT FALSE,
    deleted_at DATETIME NULL,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES complaint_categories(id),
    FOREIGN KEY (issue_id) REFERENCES complaint_issues(id)
);

-- 5. Notifications Table
CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    complaint_id BIGINT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE SET NULL
);

-- 6. Complaint History Table
CREATE TABLE complaint_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    old_status VARCHAR(30) NOT NULL,
    new_status VARCHAR(30) NOT NULL,
    response TEXT,
    updated_by VARCHAR(100) NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);
```

---

## ⚡ Setup & Run Instructions

### Prerequisites
1. **Java JDK 21** installed (`java -version`).
2. **MySQL Server** installed and running on port `3306`.
3. Create database `campus_complaint_db` (or allow Spring Boot auto-creation).

### Database Configuration
Update `src/main/resources/application.properties` with your MySQL credentials:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/campus_complaint_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=root
```

### Running the Application

1. Open terminal in project root directory:
   ```bash
   mvn spring-boot:run
   ```
   *or using Maven Wrapper:*
   ```bash
   ./mvnw spring-boot:run
   ```

2. Open browser and navigate to:
   **`http://localhost:8080`**

---

## 🔐 Credentials & Default Seeding

On startup, the system automatically seeds the default Admin account and 15 complaint categories with their sub-issues:

* **Default Admin Account**:
  * **Email**: `admin@college.edu`
  * **Password**: `admin123`
  * **Role**: Admin / College Office

---

## 📡 REST API Endpoint Summary

### Authentication
* `POST /api/auth/register` - Register a student
* `POST /api/auth/login` - Authenticate user & get JWT token

### Student Operations
* `POST /api/complaints` - Submit a new complaint
* `GET /api/complaints/my-complaints` - Get complaints for logged-in student
* `GET /api/complaints/{id}` - View complaint details
* `GET /api/complaints/{id}/history` - View complaint status timeline
* `DELETE /api/complaints/{id}` - Soft-delete complaint
* `GET /api/complaints/stats` - Fetch dashboard metrics

### Admin Operations
* `GET /api/admin/complaints` - Search & filter all student complaints
* `PUT /api/admin/complaints/{id}/status` - Update status & add admin response
* `DELETE /api/admin/complaints/{id}` - Soft-delete complaint from admin board
* `GET /api/admin/stats` - Fetch admin metrics
* `POST /api/admin/categories` - Create new category
* `DELETE /api/admin/categories/{id}` - Delete category
* `POST /api/admin/issues` - Add issue to category
* `DELETE /api/admin/issues/{id}` - Delete issue

### Notifications
* `GET /api/notifications` - Fetch user notifications
* `PUT /api/notifications/{id}/read` - Mark notification as read
* `PUT /api/notifications/read-all` - Mark all notifications as read

---

## 🔮 Future Enhancements
* Email & SMS alerts integration (Twilio / SendGrid)
* Attachment support (S3 / local file upload for images & documents)
* Departmental routing & sub-admin escalation levels
* Analytics dashboard with export to PDF / Excel reports
