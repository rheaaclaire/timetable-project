USE timetable;

CREATE TABLE IF NOT EXISTS syllabus_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  department VARCHAR(50) NOT NULL,
  year INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  uploaded_by VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS syllabus_topics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  syllabus_id INT NOT NULL,
  subject VARCHAR(255),
  unit VARCHAR(100),
  topic TEXT NOT NULL,
  raw_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (syllabus_id) REFERENCES syllabus_files(id) ON DELETE CASCADE
);

USE timetable;

DROP TABLE IF EXISTS syllabus_topics;
DROP TABLE IF EXISTS syllabus_files;