-- Full Stack Student Management System - MySQL Schema
-- Database: student_management_fullstack

CREATE DATABASE IF NOT EXISTS student_management_fullstack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management_fullstack;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  date_of_birth DATE NULL,
  gender VARCHAR(30) NULL,
  department VARCHAR(100) NOT NULL,
  course VARCHAR(100) NOT NULL,
  semester INT NULL,
  academic_year VARCHAR(30) NULL,
  enrollment_date DATE NULL,
  status ENUM('Active', 'Inactive', 'Graduated') NOT NULL DEFAULT 'Active',
  city VARCHAR(80) NULL,
  state VARCHAR(80) NULL,
  country VARCHAR(80) NULL,
  is_sample TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_students_department (department),
  INDEX idx_students_status (status),
  INDEX idx_students_semester (semester),
  INDEX idx_students_full_name (full_name),
  INDEX idx_students_enrollment_date (enrollment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
