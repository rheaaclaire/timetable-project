import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../services/api";

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function getDayFromDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return DAY_NAMES[date.getDay()] || "";
}

function normalizeTime(time) {
  return String(time || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/[–—]/g, "-")
    .replace(/(\d{2}:\d{2}):\d{2}/g, "$1");
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function DailyPlanner({ user }) {
  const facultyName = user?.facultyName || user?.name || "";
  const teacherName = user?.name || facultyName;

  const [selectedDate, setSelectedDate] = useState(todayInputValue());
  const [slots, setSlots] = useState([]);
  const [entries, setEntries] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    id: null,
    topicTaught: "",
    teachingMethod: "Chalk and Talk",
    attendanceCount: "",
    totalStudents: "",
    homework: "",
    remarks: "",
    notes: "",
    status: "COMPLETED"
  });

  const selectedDay = getDayFromDate(selectedDate);

  const loadTeacherTimetable = useCallback(async () => {
    if (!facultyName) {
      setMessage("No faculty name is linked to this teacher account.");
      return;
    }

    try {
      const res = await API.get("/teacher-timetable", {
        params: { facultyName }
      });

      setSlots(res.data.slots || []);
    } catch (err) {
      setSlots([]);
      setMessage(err.response?.data?.message || "Could not load today's timetable.");
    }
  }, [facultyName]);

  const loadEntries = useCallback(async () => {
    if (!facultyName) return;

    try {
      const res = await API.get("/planner", {
        params: {
          facultyName,
          entryDate: selectedDate
        }
      });

      setEntries(res.data.entries || []);
    } catch (err) {
      setEntries([]);
      setMessage(err.response?.data?.message || "Could not load diary entries.");
    }
  }, [facultyName, selectedDate]);

  useEffect(() => {
    loadTeacherTimetable();
  }, [loadTeacherTimetable]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const todaySlots = useMemo(() => {
    return (slots || [])
      .filter((slot) => {
        return String(slot.day || "").toUpperCase() === selectedDay;
      })
      .sort((a, b) => normalizeTime(a.time).localeCompare(normalizeTime(b.time)));
  }, [slots, selectedDay]);

  const completedCount = entries.length;
  const pendingCount = Math.max(todaySlots.length - completedCount, 0);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const findSavedEntryForSlot = (slot) => {
    return entries.find((entry) => {
      return (
        normalizeTime(entry.time) === normalizeTime(slot.time) &&
        String(entry.subject || "").trim().toLowerCase() ===
          String(slot.subject || "").trim().toLowerCase()
      );
    });
  };

  const openEntryForm = (slot) => {
    const savedEntry = findSavedEntryForSlot(slot);

    setSelectedSlot(slot);

    if (savedEntry) {
      setForm({
        id: savedEntry.id,
        topicTaught: savedEntry.topicTaught || "",
        teachingMethod: savedEntry.teachingMethod || "Chalk and Talk",
        attendanceCount: savedEntry.attendanceCount || "",
        totalStudents: savedEntry.totalStudents || "",
        homework: savedEntry.homework || "",
        remarks: savedEntry.remarks || "",
        notes: savedEntry.notes || "",
        status: savedEntry.status || "COMPLETED"
      });
      return;
    }

    setForm({
      id: null,
      topicTaught: "",
      teachingMethod: "Chalk and Talk",
      attendanceCount: "",
      totalStudents: "",
      homework: "",
      remarks: "",
      notes: "",
      status: "COMPLETED"
    });
  };

  const saveEntry = async () => {
    if (!selectedSlot) {
      setMessage("Select a lecture first.");
      return;
    }

    if (!form.topicTaught.trim()) {
      setMessage("Please enter the topic taught.");
      return;
    }

    try {
      await API.post("/planner", {
        id: form.id,
        facultyName,
        teacherName,
        entryDate: selectedDate,
        day: selectedDay,
        time: selectedSlot.time,
        department: selectedSlot.department,
        year: selectedSlot.year,
        semester: selectedSlot.semester,
        subject: selectedSlot.subject,
        topicTaught: form.topicTaught,
        teachingMethod: form.teachingMethod,
        attendanceCount: form.attendanceCount,
        totalStudents: form.totalStudents,
        homework: form.homework,
        remarks: form.remarks,
        notes: form.notes,
        status: form.status
      });

      setMessage("Teaching diary entry saved successfully.");
      setSelectedSlot(null);
      await loadEntries();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not save diary entry.");
    }
  };

  const deleteEntry = async (entryId) => {
    try {
      await API.delete(`/planner/${entryId}`, {
        params: { facultyName }
      });

      setMessage("Diary entry deleted.");
      await loadEntries();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not delete diary entry.");
    }
  };

  const generateSmartSummary = () => {
    const subject = selectedSlot?.subject || "the subject";
    const topic = form.topicTaught || "the selected topic";

    const summary = `The lecture covered ${topic} in ${subject}. Important concepts were explained with examples, and students were encouraged to participate through discussion and problem solving. Doubts were clarified during the session.`;

    setForm((current) => ({
      ...current,
      notes: summary
    }));
  };

  return (
    <div className="planner-page">
      <div className="section-heading section-heading-row">
        <div>
          <p className="section-kicker">Daily Planner</p>
          <h2>Teaching Diary</h2>
          <p className="section-copy">
            Record what was taught in each lecture for {facultyName}.
          </p>
        </div>

        <label className="selection-field planner-date-field">
          <span>Select Date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value);
              setSelectedSlot(null);
              setMessage("");
            }}
          />
        </label>
      </div>

      <div className="planner-stats">
        <div className="planner-stat-card">
          <span>Today's Lectures</span>
          <strong>{todaySlots.length}</strong>
          <p>{selectedDay || "-"} schedule</p>
        </div>

        <div className="planner-stat-card">
          <span>Entries Completed</span>
          <strong>{completedCount}</strong>
          <p>Saved diary records</p>
        </div>

        <div className="planner-stat-card">
          <span>Pending Entries</span>
          <strong>{pendingCount}</strong>
          <p>Remaining to be recorded</p>
        </div>
      </div>

      {message && <p className="status-message">{message}</p>}

      <div className="planner-layout">
        <div className="planner-card">
          <div className="section-heading">
            <p className="section-kicker">{selectedDay}</p>
            <h2>Today's Schedule</h2>
            <p className="section-copy">
              Select a lecture and add what was taught.
            </p>
          </div>

          <div className="planner-slot-list">
            {todaySlots.length ? (
              todaySlots.map((slot, index) => {
                const savedEntry = findSavedEntryForSlot(slot);
                const isActive =
                  selectedSlot &&
                  normalizeTime(selectedSlot.time) === normalizeTime(slot.time) &&
                  selectedSlot.subject === slot.subject;

                return (
                  <div
                    className={`planner-slot ${isActive ? "active" : ""}`}
                    key={`${slot.day}-${slot.time}-${slot.subject}-${index}`}
                  >
                    <div>
                      <strong>{slot.time}</strong>
                      <span>{slot.subject}</span>
                      <p>
                        {slot.department} | Year {slot.year} | Sem {slot.semester}
                      </p>
                    </div>

                    <button
                      className={savedEntry ? "secondary-button" : "primary-button"}
                      onClick={() => openEntryForm(slot)}
                    >
                      {savedEntry ? "View / Edit" : "Add Entry"}
                    </button>
                  </div>
                );
              })
            ) : (
              <p className="status-message">
                No lectures found for {selectedDay || "this date"}.
              </p>
            )}
          </div>
        </div>

        <div className="planner-card">
          <div className="section-heading">
            <p className="section-kicker">Quick Entry</p>
            <h2>{selectedSlot ? selectedSlot.subject : "Select a lecture"}</h2>
            <p className="section-copy">
              {selectedSlot
                ? `${selectedSlot.time} | ${selectedSlot.department} Year ${selectedSlot.year} Sem ${selectedSlot.semester}`
                : "Choose a lecture from the schedule to start writing."}
            </p>
          </div>

          {selectedSlot ? (
            <div className="planner-form">
              <label className="selection-field request-field-wide">
                <span>Topic Taught</span>
                <input
                  value={form.topicTaught}
                  onChange={(event) => updateForm("topicTaught", event.target.value)}
                  placeholder="Eg. Introduction to amplitude modulation"
                />
              </label>

              <label className="selection-field">
                <span>Teaching Method</span>
                <select
                  value={form.teachingMethod}
                  onChange={(event) => updateForm("teachingMethod", event.target.value)}
                >
                  <option value="Chalk and Talk">Chalk and Talk</option>
                  <option value="PPT">PPT</option>
                  <option value="Lab Demonstration">Lab Demonstration</option>
                  <option value="Discussion">Discussion</option>
                  <option value="Problem Solving">Problem Solving</option>
                  <option value="Online / Smart Board">Online / Smart Board</option>
                </select>
              </label>

              <label className="selection-field">
                <span>Attendance Count</span>
                <input
                  type="number"
                  value={form.attendanceCount}
                  onChange={(event) => updateForm("attendanceCount", event.target.value)}
                  placeholder="Eg. 42"
                />
              </label>

              <label className="selection-field">
                <span>Total Students</span>
                <input
                  type="number"
                  value={form.totalStudents}
                  onChange={(event) => updateForm("totalStudents", event.target.value)}
                  placeholder="Eg. 48"
                />
              </label>

              <label className="selection-field request-field-wide">
                <span>Homework / Assignment</span>
                <input
                  value={form.homework}
                  onChange={(event) => updateForm("homework", event.target.value)}
                  placeholder="Eg. Complete problems from Unit 1"
                />
              </label>

              <label className="selection-field request-field-wide">
                <span>Remarks</span>
                <input
                  value={form.remarks}
                  onChange={(event) => updateForm("remarks", event.target.value)}
                  placeholder="Eg. Students responded well"
                />
              </label>

              <label className="selection-field request-field-wide planner-notes-field">
                <span>Notes</span>
                <textarea
                  value={form.notes}
                  onChange={(event) => updateForm("notes", event.target.value)}
                  placeholder="Write a short explanation of what was covered..."
                />
              </label>

              <div className="planner-form-actions">
                <button className="secondary-button" onClick={generateSmartSummary}>
                  AI Summary
                </button>

                <button className="primary-button" onClick={saveEntry}>
                  Save Entry
                </button>
              </div>
            </div>
          ) : (
            <p className="status-message">
              Select any lecture from today's schedule to enter the teaching diary.
            </p>
          )}
        </div>
      </div>

      <div className="planner-card planner-table-card">
        <div className="section-heading">
          <p className="section-kicker">Saved Records</p>
          <h2>Recent Diary Entries</h2>
        </div>

        <div className="planner-table-wrapper">
          <table className="planner-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Class</th>
                <th>Subject</th>
                <th>Topic</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {entries.length ? (
                entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.entryDate)}</td>
                    <td>{entry.time}</td>
                    <td>
                      {entry.department} Y{entry.year} S{entry.semester}
                    </td>
                    <td>{entry.subject}</td>
                    <td>{entry.topicTaught || "-"}</td>
                    <td>
                      <span className="planner-status-pill">
                        {entry.status || "COMPLETED"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="secondary-button"
                        onClick={() =>
                          openEntryForm({
                            time: entry.time,
                            department: entry.department,
                            year: entry.year,
                            semester: entry.semester,
                            subject: entry.subject,
                            day: entry.day
                          })
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="secondary-button danger-button"
                        onClick={() => deleteEntry(entry.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No diary entries saved for this date.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default DailyPlanner;