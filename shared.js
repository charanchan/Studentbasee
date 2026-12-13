window.SMS = (() => {
  "use strict";

  const STUDENT_SESSION_KEY = "sms_student_portal_session_v1";
  let clientInstance = null;

  function isConfigured() {
    const cfg = window.SUPABASE_CONFIG;
    if (!cfg || typeof cfg.url !== "string" || typeof cfg.publishableKey !== "string") {
      return false;
    }
    const url = cfg.url.trim();
    const key = cfg.publishableKey.trim();
    return (
      url.startsWith("https://") &&
      !url.includes("supabase.com/dashboard") &&
      !url.includes("YOUR_SUPABASE_PROJECT_URL") &&
      key.length > 20 &&
      !key.includes("YOUR_SUPABASE_PUBLISHABLE_KEY") &&
      Boolean(window.supabase && typeof window.supabase.createClient === "function")
    );
  }

  function getClient() {
    if (!isConfigured()) {
      return null;
    }
    if (!clientInstance) {
      const { url, publishableKey } = window.SUPABASE_CONFIG;
      clientInstance = window.supabase.createClient(url.trim(), publishableKey.trim());
    }
    return clientInstance;
  }

  function requireClient() {
    const client = getClient();
    if (!client) {
      throw new Error(
        "Supabase is not configured yet. Add your Project URL and Publishable Key in supabase-config.js."
      );
    }
    return client;
  }

  function mapFromDb(row) {
    return {
      id: row.id,
      studentId: row.student_id,
      studentName: row.student_name,
      email: row.email,
      phoneNumber: row.phone_number,
      gender: row.gender,
      department: row.department,
      skills: Array.isArray(row.skills) ? row.skills : [],
      dob: row.dob,
      admissionDate: row.admission_date,
      address: row.address
    };
  }

  function mapToDb(record) {
    return {
      student_id: record.studentId,
      student_name: record.studentName,
      email: record.email,
      phone_number: record.phoneNumber,
      gender: record.gender,
      department: record.department,
      skills: record.skills,
      dob: record.dob,
      admission_date: record.admissionDate,
      address: record.address
    };
  }

  async function getCurrentUser() {
    const client = getClient();
    if (!client) return null;

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError || !sessionData.session) {
      return null;
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData.user) {
      return null;
    }
    return userData.user;
  }

  function isAdminUser(user) {
    return Boolean(user && user.app_metadata && user.app_metadata.role === "admin");
  }

  async function signIn(email, password) {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      throw error;
    }
    return data.user;
  }

  async function signOut() {
    const client = getClient();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) {
      throw error;
    }
  }

  function getStudentPortalSession() {
    try {
      const raw = sessionStorage.getItem(STUDENT_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.email === "string" && typeof parsed.studentId === "string") {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  function saveStudentPortalSession(email, studentId) {
    try {
      sessionStorage.setItem(
        STUDENT_SESSION_KEY,
        JSON.stringify({ email: email.trim(), studentId: studentId.trim() })
      );
    } catch {
      // Ignore sessionStorage errors
    }
  }

  function clearStudentPortalSession() {
    try {
      sessionStorage.removeItem(STUDENT_SESSION_KEY);
    } catch {
      // Ignore sessionStorage errors
    }
  }

  async function studentPortalLogin(email, studentId) {
    const client = requireClient();
    const cleanEmail = email.trim();
    const cleanStudentId = studentId.trim();

    const { data, error } = await client.rpc("student_portal_login", {
      p_email: cleanEmail,
      p_student_id: cleanStudentId
    });

    if (error) {
      clearStudentPortalSession();
      throw error;
    }

    saveStudentPortalSession(cleanEmail, cleanStudentId);
    return (data || []).map(mapFromDb);
  }

  async function fetchStudentsAsStudent() {
    const session = getStudentPortalSession();
    if (!session) {
      return null;
    }
    return studentPortalLogin(session.email, session.studentId);
  }

  async function fetchStudents() {
    const client = requireClient();
    const { data, error } = await client
      .from("students")
      .select(
        "id, student_id, student_name, email, phone_number, gender, department, skills, dob, admission_date, address"
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }
    return (data || []).map(mapFromDb);
  }

  async function createStudent(record) {
    const client = requireClient();
    const { data, error } = await client
      .from("students")
      .insert(mapToDb(record))
      .select(
        "id, student_id, student_name, email, phone_number, gender, department, skills, dob, admission_date, address"
      )
      .single();

    if (error) {
      throw error;
    }
    return mapFromDb(data);
  }

  async function updateStudent(originalStudentId, record) {
    const client = requireClient();
    const { data, error } = await client
      .from("students")
      .update(mapToDb(record))
      .eq("student_id", originalStudentId)
      .select(
        "id, student_id, student_name, email, phone_number, gender, department, skills, dob, admission_date, address"
      )
      .single();

    if (error) {
      throw error;
    }
    return mapFromDb(data);
  }

  async function deleteStudent(studentId) {
    const client = requireClient();
    const { error } = await client.from("students").delete().eq("student_id", studentId);
    if (error) {
      throw error;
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
    isConfigured,
    getClient,
    getCurrentUser,
    isAdminUser,
    signIn,
    signOut,
    getStudentPortalSession,
    clearStudentPortalSession,
    studentPortalLogin,
    fetchStudentsAsStudent,
    fetchStudents,
    createStudent,
    updateStudent,
    deleteStudent,
    formatDate,
    createTextEl,
    bindPasswordToggle
  };
})();
