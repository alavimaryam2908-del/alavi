const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const DATA_FILE = path.join(__dirname, "students.json");

// خواندن دانشجوها از فایل
function readStudents() {
    try {
        const data = fs.readFileSync(DATA_FILE, "utf8");
        return JSON.parse(data);
    } catch {
        return [];
    }
}

// نوشتن دانشجوها در فایل
function writeStudents(students) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

const server = http.createServer((req, res) => {
    const method = req.method;
    const url = req.url;

    // صفحه اصلی
    if (method === "GET" && url === "/") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ message: "Student API is running" }));
    }

    // لیست همه دانشجوها
    else if (method === "GET" && url === "/students") {
        const students = readStudents();
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(students));
    }

    // اطلاعات یک دانشجو یا محاسبه معدل
    else if (method === "GET" && url.startsWith("/students/")) {
        const idPart = url.split("/")[2];
        if (idPart === "average") {
            const students = readStudents();
            const avg = students.length ? students.reduce((a, s) => a + s.grade, 0) / students.length : 0;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ average: avg }));
            return;
        }
        const id = parseInt(idPart);
        const students = readStudents();
        const student = students.find(s => s.id === id);
        res.setHeader("Content-Type", "application/json");
        if (student) res.end(JSON.stringify(student));
        else res.statusCode = 404, res.end(JSON.stringify({ error: "Student not found" }));
    }

    // اضافه کردن دانشجو
    else if (method === "POST" && url === "/students") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            try {
                const newStudent = JSON.parse(body);
                const students = readStudents();
                students.push(newStudent);
                writeStudents(students);
                res.statusCode = 201;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ message: "Student added" }));
            } catch {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ message: "Invalid JSON" }));
            }
        });
    }

    // حذف دانشجو
    else if (method === "DELETE" && url.startsWith("/students/")) {
        const id = parseInt(url.split("/")[2]);
        let students = readStudents();
        const initialLength = students.length;
        students = students.filter(s => s.id !== id);
        writeStudents(students);
        res.setHeader("Content-Type", "application/json");
        if (students.length < initialLength) res.end(JSON.stringify({ message: "Student deleted" }));
        else res.statusCode = 404, res.end(JSON.stringify({ error: "Student not found" }));
    }

    else {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ message: "Route not found" }));
    }
});

server.listen(PORT, () => {
    console.log("Server running on port"+PORT);
});