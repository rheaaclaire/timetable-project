const mysql = require("mysql2");

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "12345678",
  database: "timetable"
});

console.log("✅ MySQL Pool Ready");

module.exports = db;
