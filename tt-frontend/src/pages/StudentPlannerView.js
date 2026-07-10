import { useEffect, useState } from "react";
import API from "../services/api";

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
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

function StudentPlannerView({ user, department, year, semester }) {
  const [selectedDate, setSelectedDate] = useState(todayInputValue());
  const [entries, setEntries] = useState([]);
  const [message, setMessage] = useState("");

  const loadEntries = async () => {
    try {
      const res = await API.get("/planner/class", {
        params: {
          department: user?.department || department,
          year,
          semester,
          entryDate: selectedDate
        }
      });

      setEntries(res.data.entries || []);
    } catch (err) {
      setEntries([]);
      setMessage(err.response?.data?.message || "Could not load daily planner.");
    }
  };

  useEffect(() => {
    loadEntries();
  }, [selectedDate, department, year, semester]);

  return (
    <div className="planner-page">
      <div className="section-heading section-heading-row">
        <div>
          <p className="section-kicker">Student View</p>
          <h2>Daily Planner / Teaching Diary</h2>
          <p className="section-copy">
            View what topics were taught in college for your selected class.
          </p>
        </div>

        <label className="selection-field planner-date-field">
          <span>Select Date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value);
              setMessage("");
            }}
          />
        </label>
      </div>

      {message && <p className="status-message">{message}</p>}

      <div className="planner-stats">
        <div className="planner-stat-card">
          <span>Total Entries</span>
          <strong>{entries.length}</strong>
          <p>Teaching records for selected date</p>
        </div>

        <div className="planner-stat-card">
          <span>Department</span>
          <strong>{user?.department || department}</strong>
          <p>Student department</p>
        </div>

        <div className="planner-stat-card">
          <span>Class</span>
          <strong>
            Y{year} S{semester}
          </strong>
          <p>Selected timetable class</p>
        </div>
      </div>

      <div className="planner-card planner-table-card">
        <div className="section-heading">
          <p className="section-kicker">Class Diary</p>
          <h2>{formatDate(selectedDate)}</h2>
          <p className="section-copy">
            These entries are added by faculty members after each lecture.
          </p>
        </div>

        <div className="student-diary-list">
          {entries.length ? (
            entries.map((entry) => (
              <div className="student-diary-card" key={entry.id}>
                <div className="student-diary-top">
                  <div>
                    <strong>{entry.subject}</strong>
                    <p>
                      {entry.time} | {entry.facultyName || entry.teacherName}
                    </p>
                  </div>

                  <span className="planner-status-pill">
                    {entry.status || "COMPLETED"}
                  </span>
                </div>

                <div className="student-diary-body">
                  <p>
                    <b>Topic Taught:</b> {entry.topicTaught || "-"}
                  </p>

                  {entry.teachingMethod && (
                    <p>
                      <b>Teaching Method:</b> {entry.teachingMethod}
                    </p>
                  )}

                  {entry.notes && (
                    <p>
                      <b>Lecture Summary:</b> {entry.notes}
                    </p>
                  )}

                  {entry.homework && (
                    <p>
                      <b>Homework / Assignment:</b> {entry.homework}
                    </p>
                  )}

                  {entry.remarks && (
                    <p>
                      <b>Remarks:</b> {entry.remarks}
                    </p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="status-message">
              No teaching diary entries are available for this date.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentPlannerView;