USE timetable;

CREATE TABLE IF NOT EXISTS teaching_diary (
  id INT AUTO_INCREMENT PRIMARY KEY,

  faculty_name VARCHAR(150) NOT NULL,
  teacher_name VARCHAR(150),

  entry_date DATE NOT NULL,
  day VARCHAR(20) NOT NULL,
  time VARCHAR(30) NOT NULL,

  department VARCHAR(50),
  year INT,
  semester INT,
  subject VARCHAR(255),

  topic_taught TEXT,
  teaching_method VARCHAR(100),
  attendance_count INT,
  total_students INT,
  homework TEXT,
  remarks TEXT,
  notes TEXT,

  status VARCHAR(30) DEFAULT 'COMPLETED',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);