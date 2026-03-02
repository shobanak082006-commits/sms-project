const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const session = require("express-session");

const app = express();

/* ===========================
   MIDDLEWARE
=========================== */

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: "sms-secret-key",
  resave: false,
  saveUninitialized: true
}));

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

/* ===========================
   MONGODB CONNECTION
=========================== */

mongoose.connect("mongodb://127.0.0.1:27017/studentDB")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log("DB Error:", err));

/* ===========================
   STUDENT SCHEMA
=========================== */

const studentSchema = new mongoose.Schema({
  name: String,
  registerNo: { type: String, unique: true, trim: true },
  phone: String,
  address: String,
  dob: String,
  bloodGroup: String,
  fatherName: String,
  motherName: String,
  parentPhone: String,
  caste: String,
  religion: String,
  attendancePercentage: String,
  semesterPercentage: String,
  photo: String
});

const Student = mongoose.model("Student", studentSchema);

/* ===========================
   MULTER SETUP
=========================== */

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

/* ===========================
   LOGIN
=========================== */

app.post("/login", (req, res) => {
  const phone = req.body.phone?.trim();
  const password = req.body.password?.trim();

  if (phone === "9876543210" && password === "admin@123") {
    req.session.admin = true;
    res.redirect("/dashboard");
  } else {
    res.send("Invalid Login");
  }
});

/* ===========================
   DASHBOARD
=========================== */

app.get("/dashboard", (req, res) => {
  if (req.session.admin) {
    res.sendFile(__dirname + "/public/dashboard.html");
  } else {
    res.redirect("/login.html");
  }
});

/* ===========================
   LOGOUT
=========================== */

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login.html");
  });
});

/* ===========================
   ADD STUDENT
=========================== */

app.post("/add-student", upload.single("photo"), async (req, res) => {

  try {

    const photoName = req.file ? req.file.filename : "";

    const newStudent = new Student({
      name: req.body.name,
      registerNo: req.body.registerNo?.trim(),
      phone: req.body.phone,
      address: req.body.address,
      dob: req.body.dob,
      bloodGroup: req.body.bloodGroup,
      fatherName: req.body.fatherName,
      motherName: req.body.motherName,
      parentPhone: req.body.parentPhone,
      caste: req.body.caste,
      religion: req.body.religion,
      attendancePercentage: req.body.attendancePercentage,
      semesterPercentage: req.body.semesterPercentage,
      photo: photoName
    });

    await newStudent.save();
    res.redirect("/dashboard");

  } catch (error) {
    console.log("Add Error:", error);
    res.send("Register Number Already Exists or Error Occurred");
  }

});

/* ===========================
   SEARCH STUDENT
=========================== */

app.get("/student/:regNo", async (req, res) => {

  try {
    const regNo = req.params.regNo.trim();

    const student = await Student.findOne({ registerNo: regNo });

    if (!student) {
      return res.json({ message: "Not Found" });
    }

    res.json(student);

  } catch (error) {
    console.log("Search Error:", error);
    res.json({ message: "Error Occurred" });
  }

});

/* ===========================
   DELETE STUDENT
=========================== */

app.delete("/delete-student/:regNo", async (req, res) => {

  try {
    const regNo = req.params.regNo.trim();

    const deleted = await Student.findOneAndDelete({ registerNo: regNo });

    if (!deleted) {
      return res.json({ message: "Student Not Found" });
    }

    res.json({ message: "Deleted Successfully" });

  } catch (error) {
    console.log("Delete Error:", error);
    res.json({ message: "Error Occurred" });
  }

});

/* ===========================
   EDIT PAGE
=========================== */

app.get("/edit-student/:regNo", async (req, res) => {

  if (!req.session.admin) {
    return res.redirect("/login.html");
  }

  const regNo = req.params.regNo.trim();
  const student = await Student.findOne({ registerNo: regNo });

  if (!student) return res.send("Student Not Found");

  res.send(`
    <h2>Edit Student</h2>
    <form method="POST" action="/update-student/${student.registerNo}">
      <input name="name" value="${student.name}" placeholder="Name"/><br/><br/>
      <input name="phone" value="${student.phone}" placeholder="Phone"/><br/><br/>
      <input name="address" value="${student.address}" placeholder="Address"/><br/><br/>
      <input name="attendancePercentage" value="${student.attendancePercentage}" placeholder="Attendance %"/><br/><br/>
      <input name="semesterPercentage" value="${student.semesterPercentage}" placeholder="Semester %"/><br/><br/>
      <button type="submit">Update</button>
    </form>
  `);
});

/* ===========================
   UPDATE STUDENT
=========================== */

app.post("/update-student/:regNo", async (req, res) => {

  try {

    const regNo = req.params.regNo.trim();

    await Student.findOneAndUpdate(
      { registerNo: regNo },
      {
        name: req.body.name,
        phone: req.body.phone,
        address: req.body.address,
        attendancePercentage: req.body.attendancePercentage,
        semesterPercentage: req.body.semesterPercentage
      }
    );

    res.redirect("/dashboard");

  } catch (error) {
    console.log("Update Error:", error);
    res.send("Update Failed");
  }

});

/* ===========================
   SERVER START
=========================== */

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});