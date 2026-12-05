-- Pameran Digital: setiap karya wajib melekat pada satu unit sekolah.
CREATE TABLE IF NOT EXISTS student_works (
  id INT AUTO_INCREMENT PRIMARY KEY,
  unit_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  category VARCHAR(100) NULL,
  author_name VARCHAR(120) NULL,
  class_name VARCHAR(100) NULL,
  file_url VARCHAR(255) NOT NULL,
  media_type ENUM('image', 'pdf') NOT NULL,
  cover_url VARCHAR(255) NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  published_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_student_works_unit_status (unit_id, status, published_at, id),
  CONSTRAINT fk_student_works_unit FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE RESTRICT
);
