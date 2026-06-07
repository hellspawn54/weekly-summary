const express = require("express");
const mysql = require("mysql2");
const app = express();

// --- DATABASE CONNECTION ---
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
});

// --- WEEKLY SUMMARY ROUTE ---
app.get("/", (req, res) => {
    let selectedMonday = req.query.monday || getMonday();
    let selectedSunday = getSunday(selectedMonday);

    const sql = `
        SELECT EmployeeName, SUM(HoursWorked) AS WeeklyHours
        FROM WorkHours
        WHERE Date BETWEEN ? AND ?
        GROUP BY EmployeeName
        ORDER BY EmployeeName
    `;

    db.query(sql, [selectedMonday, selectedSunday], (err, results) => {
        if (err) return res.send("Database error: " + err);

        let rows = results.map(r => `
            <tr>
                <td>${r.EmployeeName}</td>
                <td>${r.WeeklyHours}</td>
            </tr>
        `).join("");

        res.send(`
            <html>
            <head>
                <title>Weekly Summary</title>
                <style>
                    body { font-family: Arial; padding: 20px; }
                    table { border-collapse: collapse; width: 400px; margin-top: 20px; }
                    th, td { border: 1px solid #ccc; padding: 8px; }
                    th { background: #eee; }
                </style>
            </head>
            <body>
                <h2>Weekly Summary</h2>

                <form method="GET">
                    <label>Select Monday:</label>
                    <input type="date" name="monday" value="${selectedMonday}">
                    <button type="submit">Show Week</button>
                </form>

                <p><strong>Week:</strong> ${selectedMonday} → ${selectedSunday}</p>

                <table>
                    <tr>
                        <th>Employee</th>
                        <th>Total Hours</th>
                    </tr>
                    ${rows || "<tr><td colspan='2'>No entries for this week</td></tr>"}
                </table>
            </body>
            </html>
        `);
    });
});

// --- FUNCTIONS ---
function getMonday() {
    let d = new Date();
    let day = d.getDay();
    let diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff)).toISOString().split("T")[0];
}

function getSunday(monday) {
    let d = new Date(monday);
    d.setDate(d.getDate() + 6);
    return d.toISOString().split("T")[0];
}

app.listen(3000, () => console.log("Weekly summary running on port 3000"));
