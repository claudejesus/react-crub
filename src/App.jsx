
import { useEffect, useMemo, useState } from "react";
import "./app.css";

const STORAGE_KEY = "student_manager";

const MANAGER = {
  id: "manager-1",
  name: "School Manager",
  email: "manager@school.com",
  password: "Admin123!",
  role: "manager",
};

function readStore() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "null"
    );

    if (saved && Array.isArray(saved.students)) {
      return saved;
    }
  } catch {
    // Start with an empty student list if saved data is invalid.
  }

  return { students: [] };
}

function App() {
  const [store, setStore] = useState(readStore);

  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("school_session") || "null"
      );
    } catch {
      return null;
    }
  });

  const [login, setLogin] = useState({
    email: "",
    password: "",
  });

  const [loginError, setLoginError] = useState("");
  const [activePage, setActivePage] = useState("overview");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  const [studentForm, setStudentForm] = useState({
    name: "",
    email: "",
    password: "",
    studentNumber: "",
    course: "",
    year: "Year 1",
  });

  const [editingId, setEditingId] = useState(null);
  const [studentToPrint, setStudentToPrint] = useState(null);

  // Save student information whenever the store changes.
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(store)
    );
  }, [store]);

  // Keep the current login for this browser tab.
  useEffect(() => {
    if (session) {
      sessionStorage.setItem(
        "school_session",
        JSON.stringify(session)
      );
    } else {
      sessionStorage.removeItem("school_session");
    }
  }, [session]);

  // Print the selected student's information.
  useEffect(() => {
    if (!studentToPrint) return;

    const handleAfterPrint = () => {
      setStudentToPrint(null);
    };

    window.addEventListener("afterprint", handleAfterPrint);

    const timer = window.setTimeout(() => {
      window.print();
    }, 300);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(
        "afterprint",
        handleAfterPrint
      );
    };
  }, [studentToPrint]);

  const students = store.students || [];

  // Search students.
  const visibleStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return students;

    return students.filter((student) =>
      [
        student.name,
        student.email,
        student.studentNumber,
        student.course,
        student.year,
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [students, search]);

  const currentStudent =
    session?.role === "student"
      ? students.find(
          (student) => student.id === session.id
        )
      : null;

  // Login.
  function handleLogin(event) {
    event.preventDefault();
    setLoginError("");

    const email = login.email.trim().toLowerCase();

    // Manager login.
    if (
      email === MANAGER.email &&
      login.password === MANAGER.password
    ) {
      setSession({
        id: MANAGER.id,
        name: MANAGER.name,
        email: MANAGER.email,
        role: "manager",
      });

      setActivePage("overview");
      setLogin({ email: "", password: "" });
      return;
    }

    // Student login.
    const student = students.find(
      (item) =>
        item.email.toLowerCase() === email &&
        item.password === login.password
    );

    if (!student) {
      setLoginError(
        "Invalid email or password. Ask the manager if you need an account."
      );
      return;
    }

    setSession({
      id: student.id,
      name: student.name,
      email: student.email,
      role: "student",
    });

    setLogin({ email: "", password: "" });
  }

  // Logout.
  function handleLogout() {
    setSession(null);
    setActivePage("overview");
    setSearch("");
    setNotice("");
    setStudentToPrint(null);
  }

  // Reset student form.
  function resetStudentForm() {
    setStudentForm({
      name: "",
      email: "",
      password: "",
      studentNumber: "",
      course: "",
      year: "Year 1",
    });

    setEditingId(null);
  }

  // Create or update a student.
  function handleStudentSubmit(event) {
    event.preventDefault();

    const name = studentForm.name.trim();
    const email = studentForm.email.trim().toLowerCase();
    const studentNumber = studentForm.studentNumber.trim();
    const course = studentForm.course.trim();

    if (
      !name ||
      !email ||
      !studentNumber ||
      !course ||
      (!editingId && !studentForm.password)
    ) {
      setNotice("Please complete all required fields.");
      return;
    }

    const duplicateEmail = students.some(
      (student) =>
        student.email.toLowerCase() === email &&
        student.id !== editingId
    );

    const duplicateNumber = students.some(
      (student) =>
        student.studentNumber.toLowerCase() ===
          studentNumber.toLowerCase() &&
        student.id !== editingId
    );

    if (duplicateEmail) {
      setNotice(
        "A student account already uses this email address."
      );
      return;
    }

    if (duplicateNumber) {
      setNotice("This student number is already in use.");
      return;
    }

    if (
      !editingId &&
      studentForm.password.length < 6
    ) {
      setNotice(
        "The initial password must contain at least 6 characters."
      );
      return;
    }

    if (editingId) {
      setStore((previous) => ({
        ...previous,
        students: previous.students.map((student) =>
          student.id === editingId
            ? {
                ...student,
                name,
                email,
                studentNumber,
                course,
                year: studentForm.year,
              }
            : student
        ),
      }));

      setNotice("Student details updated successfully.");
    } else {
      const newStudent = {
        id: `student-${Date.now()}`,
        name,
        email,
        password: studentForm.password,
        studentNumber,
        course,
        year: studentForm.year,
        createdAt: new Date().toISOString(),
        role: "student",
      };

      setStore((previous) => ({
        ...previous,
        students: [
          ...previous.students,
          newStudent,
        ],
      }));

      setNotice(
        `Account created for ${name}. Give the student their login email and initial password securely.`
      );
    }

    resetStudentForm();
    setActivePage("students");
  }

  // Edit student.
  function editStudent(student) {
    setStudentForm({
      name: student.name,
      email: student.email,
      password: "",
      studentNumber: student.studentNumber,
      course: student.course,
      year: student.year || "Year 1",
    });

    setEditingId(student.id);
    setNotice("");
    setActivePage("create");
  }

  // Delete student.
  function deleteStudent(student) {
    const confirmed = window.confirm(
      `Delete the account for ${student.name}? This cannot be undone.`
    );

    if (!confirmed) return;

    setStore((previous) => ({
      ...previous,
      students: previous.students.filter(
        (item) => item.id !== student.id
      ),
    }));

    setNotice(`${student.name}'s account was deleted.`);
  }

  // Print one student's information.
  function handlePrintStudent(student) {
    setStudentToPrint(student);
  }

  // EXPORT ALL STUDENTS TO CSV.
  // This function is inside App(), so it can access students and setNotice.
  function exportAllStudents() {
    if (students.length === 0) {
      setNotice("There are no students to export.");
      return;
    }

    const headers = [
      "Full Name",
      "Email Address",
      "Student Number",
      "Course",
      "Academic Year",
      "Account Status",
      "Date Created",
    ];

    const rows = students.map((student) => [
      student.name,
      student.email,
      student.studentNumber,
      student.course,
      student.year || "Year 1",
      "Active",
      student.createdAt
        ? new Date(student.createdAt).toLocaleDateString()
        : "",
    ]);

    // Escape commas, quotes and other CSV characters.
    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\r\n");

    // UTF-8 BOM helps Microsoft Excel display characters correctly.
    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "all_students.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    setNotice(
      `${students.length} student record(s) exported successfully.`
    );
  }

  // LOGIN PAGE.
  if (!session) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <div className="brand-mark">SMS</div>

          <p className="eyebrow">
            SCHOOL MANAGEMENT SYSTEM
          </p>

          <h1>Welcome back</h1>

          <p className="muted">
            Sign in to access your student or manager dashboard.
          </p>

          {loginError && (
            <div className="alert alert-error" role="alert">
              {loginError}
            </div>
          )}

          <form
            onSubmit={handleLogin}
            className="login-form"
          >
            <label htmlFor="login-email">
              Email address
            </label>

            <input
              id="login-email"
              type="email"
              autoComplete="username"
              required
              placeholder="name@school.com"
              value={login.email}
              onChange={(event) =>
                setLogin({
                  ...login,
                  email: event.target.value,
                })
              }
            />

            <label htmlFor="login-password">
              Password
            </label>

            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={login.password}
              onChange={(event) =>
                setLogin({
                  ...login,
                  password: event.target.value,
                })
              }
            />

            <button
              className="button button-primary button-full"
              type="submit"
            >
              Sign in
            </button>
          </form>
        </section>

        <p className="login-footer">
          Student Management System · application
        </p>
      </main>
    );
  }

  // STUDENT DASHBOARD.
  if (session.role === "student") {
    if (!currentStudent) {
      return (
        <main className="login-shell">
          <section className="login-card">
            <h1>Account unavailable</h1>

            <p className="muted">
              Your account may have been removed by the manager.
            </p>

            <button
              className="button button-primary"
              onClick={handleLogout}
            >
              Back to sign in
            </button>
          </section>
        </main>
      );
    }

    return (
      <div className="System-layout student-layout">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-mark small">SM</span>
            <span>Student System</span>
          </div>

          <div className="sidebar-label">MY SPACE</div>

          <button className="nav-link active">
            <span>▦</span> My dashboard
          </button>

          <div className="sidebar-bottom">
            <div className="profile-mini">
              <div className="avatar">
                {currentStudent.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{currentStudent.name}</strong>
                <small>Student</small>
              </div>
            </div>

            <button
              className="nav-link logout-link"
              onClick={handleLogout}
            >
              <span>↪</span> Sign out
            </button>
          </div>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div>
              <span className="muted">Student System /</span>{" "}
              Dashboard
            </div>

            <span className="topbar-user">
              Welcome, {currentStudent.name.split(" ")[0]}
            </span>
          </header>

          <div className="page-content">
            <div className="page-heading">
              <div>
                <p className="eyebrow">
                  YOUR LEARNING SPACE
                </p>

                <h1>My dashboard</h1>

                <p className="muted">
                  View your registered student information.
                </p>
              </div>
            </div>

            <section className="welcome-panel">
              <div>
                <p className="eyebrow light">
                  WELCOME BACK
                </p>

                <h2>
                  Hello, {currentStudent.name.split(" ")[0]}!
                </h2>

                <p>
                  Your student account is active. Contact the
                  school manager if any information needs to be
                  corrected.
                </p>
              </div>

              <div className="welcome-symbol">✦</div>
            </section>

            <div className="stat-grid student-stats">
              <article className="stat-card">
                <span className="stat-icon blue">▣</span>

                <div>
                  <p>Student number</p>
                  <h3>{currentStudent.studentNumber}</h3>
                </div>
              </article>

              <article className="stat-card">
                <span className="stat-icon purple">⌂</span>

                <div>
                  <p>Programme / course</p>
                  <h3>{currentStudent.course}</h3>
                </div>
              </article>

              <article className="stat-card">
                <span className="stat-icon green">◷</span>

                <div>
                  <p>Academic level</p>
                  <h3>{currentStudent.year || "Year 1"}</h3>
                </div>
              </article>
            </div>

            <section className="panel profile-panel">
              <div className="panel-heading">
                <div>
                  <h2>My profile</h2>

                  <p className="muted">
                    Personal details registered by your manager.
                  </p>
                </div>

                <span className="status-pill">
                  ● Active account
                </span>
              </div>

              <div className="profile-grid">
                <div>
                  <small>Full name</small>
                  <strong>{currentStudent.name}</strong>
                </div>

                <div>
                  <small>Email address</small>
                  <strong>{currentStudent.email}</strong>
                </div>

                <div>
                  <small>Student number</small>
                  <strong>{currentStudent.studentNumber}</strong>
                </div>

                <div>
                  <small>Course</small>
                  <strong>{currentStudent.course}</strong>
                </div>

                <div>
                  <small>Academic year</small>
                  <strong>
                    {currentStudent.year || "Year 1"}
                  </strong>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  // MANAGER DASHBOARD.
  return (
    <div className="System-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark small">SMS</span>
          <span>Manager System</span>
        </div>

        <div className="sidebar-label">MANAGEMENT</div>

        <button
          className={`nav-link ${
            activePage === "overview" ? "active" : ""
          }`}
          onClick={() => {
            setActivePage("overview");
            setNotice("");
          }}
        >
          <span>▦</span> Overview
        </button>

        <button
          className={`nav-link ${
            activePage === "students" ? "active" : ""
          }`}
          onClick={() => {
            setActivePage("students");
            setNotice("");
          }}
        >
          <span>♙</span> Students
        </button>

        <button
          className={`nav-link ${
            activePage === "create" ? "active" : ""
          }`}
          onClick={() => {
            resetStudentForm();
            setNotice("");
            setActivePage("create");
          }}
        >
          <span>＋</span> Create student
        </button>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">M</div>

            <div>
              <strong>{session.name}</strong>
              <small>Manager</small>
            </div>
          </div>

          <button
            className="nav-link logout-link"
            onClick={handleLogout}
          >
            <span>↪</span> Sign out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="muted">Manager System /</span>{" "}
            {activePage === "create"
              ? editingId
                ? "Edit student"
                : "Create student"
              : activePage === "students"
                ? "Students"
                : "Overview"}
          </div>

          <span className="topbar-user">
            ● {session.name}
          </span>
        </header>

        <div className="page-content">
          {/* OVERVIEW PAGE */}
          {activePage === "overview" && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">
                    SCHOOL ADMINISTRATION
                  </p>

                  <h1>Overview</h1>

                  <p className="muted">
                    Manage student accounts and keep student
                    records up to date.
                  </p>
                </div>

                <button
                  className="button button-primary"
                  onClick={() => {
                    resetStudentForm();
                    setNotice("");
                    setActivePage("create");
                  }}
                >
                  ＋ Create student account
                </button>
              </div>

              <div className="stat-grid">
                <article className="stat-card">
                  <span className="stat-icon blue">♙</span>

                  <div>
                    <p>Total students</p>
                    <h3>{students.length}</h3>
                    <small>Registered accounts</small>
                  </div>
                </article>

                <article className="stat-card">
                  <span className="stat-icon purple">▣</span>

                  <div>
                    <p>Courses</p>

                    <h3>
                      {
                        new Set(
                          students.map(
                            (student) => student.course
                          )
                        ).size
                      }
                    </h3>

                    <small>Unique programmes</small>
                  </div>
                </article>

                <article className="stat-card">
                  <span className="stat-icon green">✓</span>

                  <div>
                    <p>Active accounts</p>
                    <h3>{students.length}</h3>
                    <small>Student accounts created</small>
                  </div>
                </article>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recently added students</h2>

                    <p className="muted">
                      The latest student accounts created by you.
                    </p>
                  </div>

                  <button
                    className="button button-outline"
                    onClick={() => setActivePage("students")}
                  >
                    View all students →
                  </button>
                </div>

                <StudentTable
                  students={[...students].slice(-5).reverse()}
                  onEdit={editStudent}
                  onDelete={deleteStudent}
                  onPrint={handlePrintStudent}
                />
              </section>
            </>
          )}

          {/* STUDENTS PAGE */}
          {activePage === "students" && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">
                    STUDENT DIRECTORY
                  </p>

                  <h1>Students</h1>

                  <p className="muted">
                    Create, search, edit, export and remove
                    student accounts.
                  </p>
                </div>

                <div className="export-actions">
                  <button
                    className="button button-outline"
                    onClick={exportAllStudents}
                    type="button"
                  >
                    ↓ Export all students
                  </button>

                  <button
                    className="button button-primary"
                    onClick={() => {
                      resetStudentForm();
                      setNotice("");
                      setActivePage("create");
                    }}
                    type="button"
                  >
                    ＋ Add student
                  </button>
                </div>
              </div>

              <section className="panel">
                <div className="table-toolbar">
                  <div>
                    <h2>
                      All students{" "}
                      <span className="count-badge">
                        {students.length}
                      </span>
                    </h2>

                    <p className="muted">
                      Student account directory
                    </p>
                  </div>

                  <input
                    className="search-input"
                    type="search"
                    placeholder="Search name, email, number or course..."
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                  />
                </div>

                <StudentTable
                  students={visibleStudents}
                  onEdit={editStudent}
                  onDelete={deleteStudent}
                  onPrint={handlePrintStudent}
                />
              </section>
            </>
          )}

          {/* CREATE / EDIT STUDENT PAGE */}
          {activePage === "create" && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">
                    ACCOUNT MANAGEMENT
                  </p>

                  <h1>
                    {editingId
                      ? "Edit student"
                      : "Create student account"}
                  </h1>

                  <p className="muted">
                    {editingId
                      ? "Update the student's registered details."
                      : "Create login credentials and academic details for a new student."}
                  </p>
                </div>
              </div>

              <section className="panel form-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Student information</h2>

                    <p className="muted">
                      Fields marked with * are required.
                    </p>
                  </div>
                </div>

                <form
                  className="student-form"
                  onSubmit={handleStudentSubmit}
                >
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="student-name">
                        Full name *
                      </label>

                      <input
                        id="student-name"
                        required
                        value={studentForm.name}
                        onChange={(event) =>
                          setStudentForm({
                            ...studentForm,
                            name: event.target.value,
                          })
                        }
                        placeholder="e.g. Alex Smith"
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="student-email">
                        Email address *
                      </label>

                      <input
                        id="student-email"
                        type="email"
                        required
                        value={studentForm.email}
                        onChange={(event) =>
                          setStudentForm({
                            ...studentForm,
                            email: event.target.value,
                          })
                        }
                        placeholder="student@example.com"
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="student-number">
                        Student number *
                      </label>

                      <input
                        id="student-number"
                        required
                        value={studentForm.studentNumber}
                        onChange={(event) =>
                          setStudentForm({
                            ...studentForm,
                            studentNumber: event.target.value,
                          })
                        }
                        placeholder="e.g. STU-2026-001"
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="student-course">
                        Course / programme *
                      </label>

                      <input
                        id="student-course"
                        required
                        value={studentForm.course}
                        onChange={(event) =>
                          setStudentForm({
                            ...studentForm,
                            course: event.target.value,
                          })
                        }
                        placeholder="e.g. Information Technology"
                      />
                    </div>

                    {!editingId && (
                      <div className="field">
                        <label htmlFor="student-password">
                          Initial password *
                        </label>

                        <input
                          id="student-password"
                          type="password"
                          minLength="6"
                          required
                          value={studentForm.password}
                          onChange={(event) =>
                            setStudentForm({
                              ...studentForm,
                              password: event.target.value,
                            })
                          }
                          placeholder="At least 6 characters"
                        />

                        <small>
                          Share this with the student privately.
                        </small>
                      </div>
                    )}

                    <div className="field">
                      <label htmlFor="student-year">
                        Academic year
                      </label>

                      <select
                        id="student-year"
                        value={studentForm.year}
                        onChange={(event) =>
                          setStudentForm({
                            ...studentForm,
                            year: event.target.value,
                          })
                        }
                      >
                        <option>Year 1</option>
                        <option>Year 2</option>
                        <option>Year 3</option>
                        <option>Year 4</option>
                        <option>Year 5</option>
                      </select>
                    </div>
                  </div>

                  {notice && (
                    <div
                      className="alert alert-info"
                      role="status"
                    >
                      {notice}
                    </div>
                  )}

                  <div className="form-actions">
                    <button
                      className="button button-primary"
                      type="submit"
                    >
                      {editingId
                        ? "Save changes"
                        : "Create student account"}
                    </button>

                    <button
                      className="button button-outline"
                      type="button"
                      onClick={() => {
                        resetStudentForm();
                        setNotice("");
                        setActivePage("students");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </section>
            </>
          )}

          {notice && activePage !== "create" && (
            <div className="alert alert-info" role="status">
              {notice}
            </div>
          )}
        </div>

        {/* PRINT DOCUMENT */}
        {studentToPrint && (
          <section className="print-document">
            <div className="print-header">
              <h1>STUDENT INFORMATION</h1>
              <p>STUDENT MANAGEMENT SYSTEM</p>
            </div>

            <hr />

            <h2>Student Details</h2>

            <div className="print-details">
              <p>
                <strong>Full Name:</strong>{" "}
                {studentToPrint.name}
              </p>

              <p>
                <strong>Email Address:</strong>{" "}
                {studentToPrint.email}
              </p>

              <p>
                <strong>Student Number:</strong>{" "}
                {studentToPrint.studentNumber}
              </p>

              <p>
                <strong>Course / Programme:</strong>{" "}
                {studentToPrint.course}
              </p>

              <p>
                <strong>Academic Year:</strong>{" "}
                {studentToPrint.year || "Year 1"}
              </p>

              <p>
                <strong>Account Status:</strong> Active
              </p>
            </div>

            <div className="print-signatures">
              <p>Manager's Name: __________________________</p>
              <p>Manager's Signature: _______________________</p>
              <p>Date: ____________________________________</p>
            </div>

            <footer className="print-footer">
              Student Management System
            </footer>
          </section>
        )}
      </main>
    </div>
  );
}

// REUSABLE STUDENT TABLE.
function StudentTable({
  students,
  onEdit,
  onDelete,
  onPrint,
}) {
  if (!students.length) {
    return (
      <div className="empty-state">
        <div>♙</div>
        <h3>No students yet</h3>
        <p>Create a student account to get started.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="students-table">
        <thead>
          <tr>
            <th>STUDENT</th>
            <th>STUDENT NUMBER</th>
            <th>COURSE</th>
            <th>YEAR</th>
            <th>STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>
                <div className="student-cell">
                  <div className="avatar">
                    {student.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>{student.name}</strong>
                    <small>{student.email}</small>
                  </div>
                </div>
              </td>

              <td>{student.studentNumber}</td>
              <td>{student.course}</td>
              <td>{student.year || "Year 1"}</td>

              <td>
                <span className="status-pill">
                  ● Active
                </span>
              </td>

              <td>
                <div className="action-buttons">
                  <button
                    className="text-button"
                    onClick={() => onPrint(student)}
                    type="button"
                  >
                    Print
                  </button>

                  <button
                    className="text-button"
                    onClick={() => onEdit(student)}
                    type="button"
                  >
                    Edit
                  </button>

                  <button
                    className="text-button danger"
                    onClick={() => onDelete(student)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
