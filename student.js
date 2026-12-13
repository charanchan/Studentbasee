(() => {
  "use strict";

  const {
    isConfigured,
    getCurrentUser,
    getStudentPortalSession,
    clearStudentPortalSession,
    studentPortalLogin,
    fetchStudentsAsStudent,
    signOut,
    fetchStudents,
    formatDate,
    createTextEl,
    bindPasswordToggle
  } = window.SMS;

  // Login DOM
  const loginSection = document.getElementById("studentLoginSection");
  const loginForm = document.getElementById("studentLoginForm");
  const emailInput = document.getElementById("studentEmail");
  const passwordInput = document.getElementById("studentPassword");
  const togglePasswordBtn = document.getElementById("toggleStudentPassword");
  const loginSubmitBtn = document.getElementById("studentLoginSubmitBtn");
  const loginError = document.getElementById("studentLoginError");
  const setupNotice = document.getElementById("studentSetupNotice");
  const logoutBtn = document.getElementById("studentLogoutBtn");

  // Workspace DOM
  const workspace = document.getElementById("studentWorkspace");
  const searchInput = document.getElementById("studentSearchInput");
  const filterDepartment = document.getElementById("studentFilterDepartment");
  const tableBody = document.getElementById("studentViewTableBody");
  const tableWrapper = document.getElementById("studentTableWrapper");
  const emptyState = document.getElementById("studentEmptyState");
  const recordsSubtitle = document.getElementById("studentRecordsSubtitle");
  const statTotal = document.getElementById("studentStatTotal");

  // Detail Panel DOM
  const detailPlaceholder = document.getElementById("detailPlaceholder");
  const detailContent = document.getElementById("detailContent");
  const detailStudentId = document.getElementById("detailStudentId");
  const detailStudentName = document.getElementById("detailStudentName");
  const detailDepartment = document.getElementById("detailDepartment");
  const detailEmail = document.getElementById("detailEmail");
  const detailPhone = document.getElementById("detailPhone");
  const detailGender = document.getElementById("detailGender");
  const detailDob = document.getElementById("detailDob");
  const detailAdmissionDate = document.getElementById("detailAdmissionDate");
  const detailSkills = document.getElementById("detailSkills");
  const detailAddress = document.getElementById("detailAddress");

  let students = [];
  let selectedStudentId = null;
  let lastRenderedStudentId = null;

  bindPasswordToggle(togglePasswordBtn, passwordInput);

  function renderDetailPanel(student) {
    if (!student) {
      lastRenderedStudentId = null;
      detailPlaceholder.hidden = false;
      detailContent.hidden = true;
      return;
    }

    const changed = student.studentId !== lastRenderedStudentId;
    lastRenderedStudentId = student.studentId;

    detailPlaceholder.hidden = true;
    detailContent.hidden = false;

    if (changed) {
      detailContent.classList.remove("animate-reveal");
      void detailContent.offsetWidth;
      detailContent.classList.add("animate-reveal");
    }

    detailStudentId.textContent = student.studentId;
    detailStudentName.textContent = student.studentName;
    detailDepartment.textContent = student.department;
    detailEmail.textContent = student.email;
    detailPhone.textContent = student.phoneNumber;
    detailGender.textContent = student.gender;
    detailDob.textContent = formatDate(student.dob);
    detailAdmissionDate.textContent = formatDate(student.admissionDate);
    detailAddress.textContent = student.address;

    detailSkills.replaceChildren();
    student.skills.forEach((skill) => {
      detailSkills.appendChild(createTextEl("span", "skill-chip", skill));
    });
  }

  function renderDirectory() {
    statTotal.textContent = String(students.length);

    const query = searchInput.value.trim().toLowerCase();
    const deptFilter = filterDepartment.value;

    const filtered = students.filter((student) => {
      const matchesDept = !deptFilter || student.department === deptFilter;
      if (!matchesDept) return false;
      if (!query) return true;

      const haystack = [
        student.studentId,
        student.studentName,
        student.email,
        student.department,
        ...student.skills
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    tableBody.replaceChildren();

    if (filtered.length === 0) {
      tableWrapper.hidden = true;
      emptyState.hidden = false;
      recordsSubtitle.textContent =
        students.length === 0 ? "No student records yet" : "0 matching records";
      selectedStudentId = null;
      renderDetailPanel(null);
      return;
    }

    tableWrapper.hidden = false;
    emptyState.hidden = true;
    recordsSubtitle.textContent =
      filtered.length === students.length
        ? `Showing all ${students.length} student${students.length === 1 ? "" : "s"}`
        : `Showing ${filtered.length} of ${students.length} students`;

    if (!selectedStudentId || !filtered.some((s) => s.studentId === selectedStudentId)) {
      selectedStudentId = filtered[0].studentId;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((student) => {
      const tr = document.createElement("tr");
      if (student.studentId === selectedStudentId) {
        tr.classList.add("is-selected");
      }

      const tdName = document.createElement("td");
      tdName.appendChild(createTextEl("span", "student-id-tag", student.studentId));
      tdName.appendChild(createTextEl("p", "student-name", student.studentName));

      const tdDept = document.createElement("td");
      tdDept.appendChild(createTextEl("span", "dept-badge", student.department));

      const tdEmail = document.createElement("td");
      tdEmail.appendChild(createTextEl("p", "meta-line", student.email));

      const tdAction = document.createElement("td");
      const viewBtn = createTextEl("button", "btn btn-secondary btn-sm", "View");
      viewBtn.type = "button";
      viewBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        selectedStudentId = student.studentId;
        renderDirectory();
      });
      tdAction.appendChild(viewBtn);

      tr.addEventListener("click", () => {
        selectedStudentId = student.studentId;
        renderDirectory();
      });

      tr.append(tdName, tdDept, tdEmail, tdAction);
      fragment.appendChild(tr);
    });

    tableBody.appendChild(fragment);

    const activeStudent = filtered.find((s) => s.studentId === selectedStudentId) || null;
    renderDetailPanel(activeStudent);
  }

  async function loadAndRenderDirectory() {
    recordsSubtitle.textContent = "Loading student records...";
    try {
      students = await fetchStudents();
      renderDirectory();
    } catch (error) {
      students = [];
      renderDirectory();
      recordsSubtitle.textContent = error.message || "Failed to load student records.";
    }
  }

  async function syncAuthView() {
    const configured = isConfigured();
    setupNotice.hidden = configured;
    loginSubmitBtn.disabled = !configured;

    if (!configured) {
      loginSection.hidden = false;
      workspace.hidden = true;
      logoutBtn.hidden = true;
      return;
    }

    let authed = false;

    if (getStudentPortalSession()) {
      try {
        students = await fetchStudentsAsStudent();
        authed = Array.isArray(students);
      } catch {
        clearStudentPortalSession();
        students = [];
      }
    } else {
      const user = await getCurrentUser();
      if (user) {
        authed = true;
      }
    }

    loginSection.hidden = authed;
    workspace.hidden = !authed;
    logoutBtn.hidden = !authed;

    if (authed) {
      if (getStudentPortalSession()) {
        renderDirectory();
      } else {
        await loadAndRenderDirectory();
      }
    } else {
      passwordInput.value = "";
      emailInput.focus();
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.hidden = true;
    loginError.textContent = "";

    const email = emailInput.value.trim();
    const studentIdPassword = passwordInput.value.trim();

    if (!email) {
      loginError.textContent = "Please enter your email address.";
      loginError.hidden = false;
      emailInput.focus();
      return;
    }

    if (!studentIdPassword) {
      loginError.textContent = "Please enter your Student ID as the password.";
      loginError.hidden = false;
      passwordInput.focus();
      return;
    }

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = "Signing in...";

    try {
      students = await studentPortalLogin(email, studentIdPassword);
      loginSection.hidden = true;
      workspace.hidden = false;
      logoutBtn.hidden = false;
      renderDirectory();
    } catch (error) {
      loginError.textContent =
        error.message || "Invalid email or Student ID. Please try again.";
      loginError.hidden = false;
      passwordInput.select();
    } finally {
      loginSubmitBtn.disabled = !isConfigured();
      loginSubmitBtn.textContent = "Login to Student View";
    }
  });

  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
      clearStudentPortalSession();
      await signOut();
      students = [];
      selectedStudentId = null;
      lastRenderedStudentId = null;
      await syncAuthView();
    } finally {
      logoutBtn.disabled = false;
    }
  });

  searchInput.addEventListener("input", renderDirectory);
  filterDepartment.addEventListener("change", renderDirectory);

  syncAuthView();
})();
