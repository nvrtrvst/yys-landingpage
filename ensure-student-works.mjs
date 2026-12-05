import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL belum diatur.");
}

const migration = await readFile(new URL("./migration_student_works.sql", import.meta.url), "utf8");
const connection = await mysql.createConnection(process.env.DATABASE_URL);

try {
  await connection.query(migration);
  await connection.execute(
    `SELECT id, unit_id, title, description, category, author_name, class_name,
            file_url, media_type, cover_url, status, published_at
     FROM student_works WHERE unit_id = ? ORDER BY created_at DESC, id DESC LIMIT 0`,
    [0]
  );
  console.log("Tabel student_works siap.");
} finally {
  await connection.end();
}
