const db = require("../config/db");

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(result);
    });
  });
}

function normalizeDate(value) {
  return String(value || "").slice(0, 10);
}

exports.getPlannerEntriesController = async (req, res) => {
  try {
    const facultyName = req.query.facultyName || "";
    const entryDate = normalizeDate(req.query.entryDate);

    if (!facultyName) {
      return res.status(400).json({ message: "Faculty name is required." });
    }

    let sql = `
      SELECT
        id,
        faculty_name AS facultyName,
        teacher_name AS teacherName,
        DATE_FORMAT(entry_date, '%Y-%m-%d') AS entryDate,
        day,
        time,
        department,
        year,
        semester,
        subject,
        topic_taught AS topicTaught,
        teaching_method AS teachingMethod,
        attendance_count AS attendanceCount,
        total_students AS totalStudents,
        homework,
        remarks,
        notes,
        status,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM teaching_diary
      WHERE faculty_name = ?
    `;

    const params = [facultyName];

    if (entryDate) {
      sql += " AND entry_date = ?";
      params.push(entryDate);
    }

    sql += " ORDER BY entry_date DESC, time ASC, id DESC";

    const entries = await query(sql, params);

    res.json({ entries });
  } catch (err) {
    console.error("GET PLANNER ENTRIES ERROR:", err);
    res.status(500).json({ message: "Could not load teaching diary entries." });
  }
};

exports.savePlannerEntryController = async (req, res) => {
  try {
    const {
      id,
      facultyName,
      teacherName,
      entryDate,
      day,
      time,
      department,
      year,
      semester,
      subject,
      topicTaught,
      teachingMethod,
      attendanceCount,
      totalStudents,
      homework,
      remarks,
      notes,
      status
    } = req.body;

    if (!facultyName || !entryDate || !day || !time || !subject) {
      return res.status(400).json({
        message: "Faculty, date, day, time, and subject are required."
      });
    }

    if (id) {
      await query(
        `
          UPDATE teaching_diary
          SET
            teacher_name = ?,
            entry_date = ?,
            day = ?,
            time = ?,
            department = ?,
            year = ?,
            semester = ?,
            subject = ?,
            topic_taught = ?,
            teaching_method = ?,
            attendance_count = ?,
            total_students = ?,
            homework = ?,
            remarks = ?,
            notes = ?,
            status = ?
          WHERE id = ? AND faculty_name = ?
        `,
        [
          teacherName || null,
          entryDate,
          day,
          time,
          department || null,
          Number(year) || null,
          Number(semester) || null,
          subject,
          topicTaught || "",
          teachingMethod || "",
          Number(attendanceCount) || 0,
          Number(totalStudents) || 0,
          homework || "",
          remarks || "",
          notes || "",
          status || "COMPLETED",
          id,
          facultyName
        ]
      );

      return res.json({ success: true, message: "Diary entry updated." });
    }

    const existing = await query(
      `
        SELECT id
        FROM teaching_diary
        WHERE faculty_name = ?
          AND entry_date = ?
          AND time = ?
          AND subject = ?
        LIMIT 1
      `,
      [facultyName, entryDate, time, subject]
    );

    if (existing.length) {
      await query(
        `
          UPDATE teaching_diary
          SET
            teacher_name = ?,
            day = ?,
            department = ?,
            year = ?,
            semester = ?,
            topic_taught = ?,
            teaching_method = ?,
            attendance_count = ?,
            total_students = ?,
            homework = ?,
            remarks = ?,
            notes = ?,
            status = ?
          WHERE id = ?
        `,
        [
          teacherName || null,
          day,
          department || null,
          Number(year) || null,
          Number(semester) || null,
          topicTaught || "",
          teachingMethod || "",
          Number(attendanceCount) || 0,
          Number(totalStudents) || 0,
          homework || "",
          remarks || "",
          notes || "",
          status || "COMPLETED",
          existing[0].id
        ]
      );

      return res.json({
        success: true,
        message: "Existing diary entry updated."
      });
    }

    await query(
      `
        INSERT INTO teaching_diary
        (
          faculty_name,
          teacher_name,
          entry_date,
          day,
          time,
          department,
          year,
          semester,
          subject,
          topic_taught,
          teaching_method,
          attendance_count,
          total_students,
          homework,
          remarks,
          notes,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        facultyName,
        teacherName || null,
        entryDate,
        day,
        time,
        department || null,
        Number(year) || null,
        Number(semester) || null,
        subject,
        topicTaught || "",
        teachingMethod || "",
        Number(attendanceCount) || 0,
        Number(totalStudents) || 0,
        homework || "",
        remarks || "",
        notes || "",
        status || "COMPLETED"
      ]
    );

    res.json({ success: true, message: "Diary entry saved." });
  } catch (err) {
    console.error("SAVE PLANNER ENTRY ERROR:", err);
    res.status(500).json({ message: "Could not save diary entry." });
  }
};

exports.deletePlannerEntryController = async (req, res) => {
  try {
    const id = req.params.id;
    const facultyName = req.query.facultyName || "";

    if (!id || !facultyName) {
      return res.status(400).json({ message: "Entry id and faculty name are required." });
    }

    await query(
      "DELETE FROM teaching_diary WHERE id = ? AND faculty_name = ?",
      [id, facultyName]
    );

    res.json({ success: true, message: "Diary entry deleted." });
  } catch (err) {
    console.error("DELETE PLANNER ENTRY ERROR:", err);
    res.status(500).json({ message: "Could not delete diary entry." });
  }
};