window.SMS = (() => {
  "use strict";

  const STORAGE_KEY = "sms_students_v1";
  const AUTH_KEY = "sms_auth_session_v1";

  const PASSWORDS = {
    admin: "admin123",
    student: "student123"
  };

  const SAMPLE_STUDENTS = [
    {
      studentId: "STU-2026-001",
      studentName: "Aarav Sharma",
      email: "aarav.sharma@university.edu",
      phoneNumber: "9876543210",
      gender: "Male",
      department: "Computer Science",
      skills: ["HTML & CSS", "JavaScript", "Python", "SQL"],
      dob: "2005-04-14",
      admissionDate: "2024-08-19",
      address: "42 Park Avenue, Sector 12, Bengaluru, Karnataka 560001"
    },
    {
      studentId: "STU-2026-002",
      studentName: "Maya Lin",
      email: "maya.lin@university.edu",
      phoneNumber: "9123456789",
      gender: "Female",
      department: "Information Technology",
      skills: ["UI/UX Design", "JavaScript", "Cloud & Git"],
      dob: "2004-11-02",
      admissionDate: "2023-09-01",
      address: "118 Lakeview Terrace, Austin, TX 78701"
    }
  ];

  function loadStudents() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_STUDENTS));
        return [...SAMPLE_STUDENTS];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [...SAMPLE_STUDENTS];
    }
  }

  function saveStudents(students) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function isAuthenticated(role) {
    const session = getSession();
    return Boolean(session[role]);
  }

  function login(role, password) {
    if (password === PASSWORDS[role]) {
      const session = getSession();
      session[role] = true;
      try {
        sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
      } catch {
        // Ignore sessionStorage errors
      }
      return true;
    }
    return false;
  }

  function logout(role) {
    const session = getSession();
    delete session[role];
    try {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
    } catch {
      // Ignore sessionStorage errors
    }
  }

  function formatDate(isoDate) {
    if (!isoDate) return "—";
    const [year, month, day] = isoDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function createTextEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function bindPasswordToggle(toggleBtn, passwordInput) {
    if (!toggleBtn || !passwordInput) return;
    toggleBtn.addEventListener("click", () => {
      const isPassword = passwordInput.type === "password";
      passwordInput.type = isPassword ? "text" : "password";
      toggleBtn.textContent = isPassword ? "Hide" : "Show";
      toggleBtn.setAttribute("aria-pressed", String(isPassword));
    });
  }

  return {
    loadStudents,
    saveStudents,
    isAuthenticated,
    login,
    logout,
    formatDate,
    createTextEl,
    bindPasswordToggle
  };
})();
