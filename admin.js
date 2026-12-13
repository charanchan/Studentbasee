(() => {
  "use strict";

  const {
    isConfigured,
    getCurrentUser,
    isAdminUser,
    signIn,
    signOut,
    fetchStudents,
    createStudent,
    updateStudent,
    deleteStudent,
    formatDate,
    createTextEl,
    bindPasswordToggle
  } = window.SMS;

  // Login DOM
  const loginSection = document.getElementById("adminLoginSection");
  const loginForm = document.getElementById("adminLoginForm");
  const emailInput = document.getElementById("adminEmail");
  const passwordInput = document.getElementById("adminPassword");
  const togglePasswordBtn = document.getElementById("toggleAdminPassword");
  const loginSubmitBtn = document.getElementById("adminLoginSubmitBtn");
  const loginError = document.getElementById("adminLoginError");
  const setupNotice = document.getElementById("adminSetupNotice");
  const logoutBtn = document.getElementById("adminLogoutBtn");
  const workspace = document.getElementById("adminWorkspace");

  // Form DOM
  const form = document.getElementById("studentForm");
  const formHeading = document.getElementById("formHeading");
  const formModeBadge = document.getElementById("formModeBadge");
  const formAlert = document.getElementById("formAlert");
  const submitBtn = document.getElementById("submitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const resetBtn = document.getElementById("resetBtn");

  const studentIdInput = document.getElementById("studentId");
  const studentNameInput = document.getElementById("studentName");
  const studentEmailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phoneNumber");
  const departmentSelect = document.getElementById("department");
  const dobInput = document.getElementById("dob");
  const admissionDateInput = document.getElementById("admissionDate");
  const addressInput = document.getElementById("address");
  const addressCount = document.getElementById("addressCount");

  // Directory DOM
  const searchInput = document.getElementById("searchInput");
  const filterDepartment = document.getElementById("filterDepartment");
  const studentTableBody = document.getElementById("studentTableBody");
  const tableWrapper = document.getElementById("tableWrapper");
  const emptyState = document.getElementById("emptyState");
  const recordsSubtitle = document.getElementById("recordsSubtitle");
  const statTotal = document.getElementById("statTotal");
  const statDepartments = document.getElementById("statDepartments");

  let students = [];
  let editingStudentId = null;
  let isSaving = false;

  const todayISO = new Date().toISOString().split("T")[0];
  dobInput.max = todayISO;

  bindPasswordToggle(togglePasswordBtn, passwordInput);

  function showAlert(message, type) {
    formAlert.textContent = message;
    formAlert.className = "form-alert";
    formAlert.hidden = false;
    void formAlert.offsetWidth;
    formAlert.className = `form-alert ${type}`;
  }

  function hideAlert() {
    formAlert.hidden = true;
    formAlert.textContent = "";
    formAlert.className = "form-alert";
  }

  function setError(errorId, message, controlEl = null) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = message;
    }
    if (controlEl) {
      if (message) {
        controlEl.setAttribute("aria-invalid", "true");
      } else {
        controlEl.removeAttribute("aria-invalid");
      }
    }
  }

  function clearAllErrors() {
    const errorIds = [
      "studentIdError",
      "studentNameError",
      "emailError",
      "phoneNumberError",
      "genderError",
      "departmentError",
      "skillsError",
      "dobError",
      "admissionDateError",
      "addressError"
    ];
    errorIds.forEach((id) => setError(id, ""));
    [
      studentIdInput,
      studentNameInput,
      studentEmailInput,
      phoneInput,
      departmentSelect,
      dobInput,
      admissionDateInput,
      addressInput
    ].forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function getSelectedGender() {
    const checked = form.querySelector('input[name="gender"]:checked');
    return checked ? checked.value : "";
  }

  function getSelectedSkills() {
    return Array.from(form.querySelectorAll('input[name="skills"]:checked')).map(
      (cb) => cb.value
    );
  }

  function validateStudentId() {
    const val = studentIdInput.value.trim();
    if (!val) {
      setError("studentIdError", "Student ID is required.", studentIdInput);
      return false;
    }
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(val)) {
      setError(
        "studentIdError",
        "Use 3–20 characters (letters, numbers, hyphens, or underscores).",
        studentIdInput
      );
      return false;
    }
    const duplicate = students.some(
      (s) =>
        s.studentId.toLowerCase() === val.toLowerCase() &&
        s.studentId !== editingStudentId
    );
    if (duplicate) {
      setError("studentIdError", "This Student ID already exists.", studentIdInput);
      return false;
    }
    setError("studentIdError", "", studentIdInput);
    return true;
  }

  function validateStudentName() {
    const val = studentNameInput.value.trim();
    if (!val) {
      setError("studentNameError", "Student name is required.", studentNameInput);
      return false;
    }
    if (val.length < 2) {
      setError("studentNameError", "Name must be at least 2 characters.", studentNameInput);
      return false;
    }
    if (!/^[A-Za-z\s.'-]+$/.test(val)) {
      setError(
        "studentNameError",
        "Name may only contain letters, spaces, periods, hyphens, and apostrophes.",
        studentNameInput
      );
      return false;
    }
    setError("studentNameError", "", studentNameInput);
    return true;
  }

  function validateEmail() {
    const val = studentEmailInput.value.trim();
    if (!val) {
      setError("emailError", "Email address is required.", studentEmailInput);
      return false;
    }
    if (studentEmailInput.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
      setError(
        "emailError",
        "Enter a valid email address (e.g. name@domain.com).",
        studentEmailInput
      );
      return false;
    }
    setError("emailError", "", studentEmailInput);
    return true;
  }

  function validatePhone() {
    const raw = phoneInput.value.trim();
    if (phoneInput.validity.badInput) {
      setError("phoneNumberError", "Phone number must contain digits only.", phoneInput);
      return false;
    }
    if (!raw) {
      setError("phoneNumberError", "Phone number is required.", phoneInput);
      return false;
    }
    if (!/^\d{7,15}$/.test(raw)) {
      setError(
        "phoneNumberError",
        "Enter a valid numeric phone number (7 to 15 digits).",
        phoneInput
      );
      return false;
    }
    setError("phoneNumberError", "", phoneInput);
    return true;
  }

  function validateGender() {
    if (!getSelectedGender()) {
      setError("genderError", "Please select a gender.");
      return false;
    }
    setError("genderError", "");
    return true;
  }

  function validateDepartment() {
    if (!departmentSelect.value) {
      setError("departmentError", "Please select a department.", departmentSelect);
      return false;
    }
    setError("departmentError", "", departmentSelect);
    return true;
  }

  function validateSkills() {
    if (getSelectedSkills().length === 0) {
      setError("skillsError", "Select at least one skill.");
      return false;
    }
    setError("skillsError", "");
    return true;
  }

  function validateDob() {
    const val = dobInput.value;
    if (!val) {
      setError("dobError", "Date of birth is required.", dobInput);
      return false;
    }
    if (val > todayISO) {
      setError("dobError", "Date of birth cannot be in the future.", dobInput);
      return false;
    }
    if (val < "1900-01-01") {
      setError("dobError", "Enter a valid date of birth after 1900.", dobInput);
      return false;
    }
    setError("dobError", "", dobInput);
    return true;
  }

  function validateAdmissionDate() {
    const val = admissionDateInput.value;
    const dobVal = dobInput.value;
    if (!val) {
      setError("admissionDateError", "Admission date is required.", admissionDateInput);
      return false;
    }
    if (val < "1950-01-01") {
      setError("admissionDateError", "Enter a valid admission date.", admissionDateInput);
      return false;
    }
    if (dobVal && val <= dobVal) {
      setError(
        "admissionDateError",
        "Admission date must be after the date of birth.",
        admissionDateInput
      );
      return false;
    }
    setError("admissionDateError", "", admissionDateInput);
    return true;
  }

  function validateAddress() {
    const val = addressInput.value.trim();
    if (!val) {
      setError("addressError", "Address is required.", addressInput);
      return false;
    }
    if (val.length < 5) {
      setError("addressError", "Address must be at least 5 characters.", addressInput);
      return false;
    }
    setError("addressError", "", addressInput);
    return true;
  }

  function validateForm() {
    const checks = [
      validateStudentId(),
      validateStudentName(),
      validateEmail(),
      validatePhone(),
      validateGender(),
      validateDepartment(),
      validateSkills(),
      validateDob(),
      validateAdmissionDate(),
      validateAddress()
    ];
    return checks.every(Boolean);
  }

  function updateAddressCounter() {
    addressCount.textContent = `${addressInput.value.length} / 250`;
  }

  function resetFormToCreateMode() {
    editingStudentId = null;
    form.reset();
    clearAllErrors();
    updateAddressCounter();
    formHeading.textContent = "Add New Student";
    submitBtn.textContent = "Add Student";
    formModeBadge.hidden = true;
    cancelEditBtn.hidden = true;
  }

  function populateFormForEdit(student) {
    editingStudentId = student.studentId;
    clearAllErrors();
    hideAlert();

    studentIdInput.value = student.studentId;
    studentNameInput.value = student.studentName;
    studentEmailInput.value = student.email;
    phoneInput.value = student.phoneNumber;
    departmentSelect.value = student.department;
    dobInput.value = student.dob;
    admissionDateInput.value = student.admissionDate;
    addressInput.value = student.address;
    updateAddressCounter();

    form.querySelectorAll('input[name="gender"]').forEach((radio) => {
      radio.checked = radio.value === student.gender;
    });

    form.querySelectorAll('input[name="skills"]').forEach((cb) => {
      cb.checked = student.skills.includes(cb.value);
    });

    formHeading.textContent = "Edit Student";
    submitBtn.textContent = "Update Student";
    formModeBadge.hidden = false;
    cancelEditBtn.hidden = false;
    studentNameInput.focus();
  }

  function updateStats() {
    statTotal.textContent = String(students.length);
    const uniqueDepts = new Set(students.map((s) => s.department));
    statDepartments.textContent = String(uniqueDepts.size);
  }

  function renderStudents() {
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
        student.phoneNumber,
        student.department,
        student.gender,
        student.address,
        ...student.skills
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    updateStats();
    studentTableBody.replaceChildren();

    if (filtered.length === 0) {
      tableWrapper.hidden = true;
      emptyState.hidden = false;
      recordsSubtitle.textContent =
        students.length === 0 ? "No student records yet" : "0 matching records";
      return;
    }

    tableWrapper.hidden = false;
    emptyState.hidden = true;
    recordsSubtitle.textContent =
      filtered.length === students.length
        ? `Showing all ${students.length} student${students.length === 1 ? "" : "s"}`
        : `Showing ${filtered.length} of ${students.length} students`;

    const fragment = document.createDocumentFragment();

    filtered.forEach((student) => {
      const tr = document.createElement("tr");

      const tdIdentity = document.createElement("td");
      tdIdentity.appendChild(createTextEl("span", "student-id-tag", student.studentId));
      tdIdentity.appendChild(createTextEl("p", "student-name", student.studentName));
      tdIdentity.appendChild(createTextEl("p", "meta-line", `Gender: ${student.gender}`));

      const tdContact = document.createElement("td");
      tdContact.appendChild(createTextEl("p", "student-name", student.email));
      tdContact.appendChild(createTextEl("p", "meta-line", `Phone: ${student.phoneNumber}`));

      const tdAcademic = document.createElement("td");
      tdAcademic.appendChild(createTextEl("span", "dept-badge", student.department));
      tdAcademic.appendChild(createTextEl("p", "meta-line", `DOB: ${formatDate(student.dob)}`));
      tdAcademic.appendChild(
        createTextEl("p", "meta-line", `Admitted: ${formatDate(student.admissionDate)}`)
      );

      const tdExtra = document.createElement("td");
      const skillsContainer = document.createElement("div");
      skillsContainer.className = "skills-list";
      student.skills.forEach((skill) => {
        skillsContainer.appendChild(createTextEl("span", "skill-chip", skill));
      });
      tdExtra.appendChild(skillsContainer);
      tdExtra.appendChild(createTextEl("p", "meta-line", student.address));

      const tdActions = document.createElement("td");
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";

      const editBtn = createTextEl("button", "btn btn-secondary btn-sm", "Edit");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => populateFormForEdit(student));

      const deleteBtn = createTextEl("button", "btn btn-danger-outline btn-sm", "Delete");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", async () => {
        deleteBtn.disabled = true;
        deleteBtn.textContent = "Deleting...";
        try {
          await deleteStudent(student.studentId);
          students = students.filter((s) => s.studentId !== student.studentId);
          if (editingStudentId === student.studentId) {
            resetFormToCreateMode();
          }
          renderStudents();
          showAlert(`Deleted record for ${student.studentName} (${student.studentId}).`, "success");
        } catch (error) {
          showAlert(error.message || "Could not delete student record.", "error");
          deleteBtn.disabled = false;
          deleteBtn.textContent = "Delete";
        }
      });

      actionsWrap.appendChild(editBtn);
      actionsWrap.appendChild(deleteBtn);
      tdActions.appendChild(actionsWrap);

      tr.append(tdIdentity, tdContact, tdAcademic, tdExtra, tdActions);
      fragment.appendChild(tr);
    });

    studentTableBody.appendChild(fragment);
  }

  async function loadAndRenderStudents() {
    recordsSubtitle.textContent = "Loading student records...";
    try {
      students = await fetchStudents();
      renderStudents();
    } catch (error) {
      students = [];
      renderStudents();
      showAlert(error.message || "Failed to load student records from Supabase.", "error");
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

    const user = await getCurrentUser();
    const isAdmin = isAdminUser(user);

    if (user && !isAdmin) {
      loginError.textContent = `Signed in as ${user.email}, which does not have admin privileges. Sign in with an admin account.`;
      loginError.hidden = false;
    }

    loginSection.hidden = isAdmin;
    workspace.hidden = !isAdmin;
    logoutBtn.hidden = !isAdmin;

    if (isAdmin) {
      loginError.hidden = true;
      updateAddressCounter();
      await loadAndRenderStudents();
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
    const password = passwordInput.value;

    if (!email) {
      loginError.textContent = "Please enter the admin email address.";
      loginError.hidden = false;
      emailInput.focus();
      return;
    }

    if (!password) {
      loginError.textContent = "Please enter the admin password.";
      loginError.hidden = false;
      passwordInput.focus();
      return;
    }

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = "Signing in...";

    try {
      const user = await signIn(email, password);
      if (!isAdminUser(user)) {
        await signOut();
        loginError.textContent =
          "This account does not have administrator privileges (app_metadata.role = 'admin').";
        loginError.hidden = false;
        passwordInput.value = "";
        return;
      }
      await syncAuthView();
    } catch (error) {
      loginError.textContent = error.message || "Sign-in failed. Please check your credentials.";
      loginError.hidden = false;
      passwordInput.select();
    } finally {
      loginSubmitBtn.disabled = !isConfigured();
      loginSubmitBtn.textContent = "Login to Admin Portal";
    }
  });

  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
      await signOut();
      students = [];
      hideAlert();
      resetFormToCreateMode();
      await syncAuthView();
    } finally {
      logoutBtn.disabled = false;
    }
  });

  phoneInput.addEventListener("keydown", (event) => {
    if (["e", "E", "+", "-", "."].includes(event.key)) {
      event.preventDefault();
    }
  });

  studentIdInput.addEventListener("input", validateStudentId);
  studentNameInput.addEventListener("input", validateStudentName);
  studentEmailInput.addEventListener("input", validateEmail);
  phoneInput.addEventListener("input", validatePhone);
  departmentSelect.addEventListener("change", validateDepartment);
  dobInput.addEventListener("change", () => {
    validateDob();
    if (admissionDateInput.value) validateAdmissionDate();
  });
  admissionDateInput.addEventListener("change", validateAdmissionDate);
  addressInput.addEventListener("input", () => {
    updateAddressCounter();
    validateAddress();
  });

  form.querySelectorAll('input[name="gender"]').forEach((radio) => {
    radio.addEventListener("change", validateGender);
  });

  form.querySelectorAll('input[name="skills"]').forEach((cb) => {
    cb.addEventListener("change", validateSkills);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSaving) return;
    hideAlert();

    if (!validateForm()) {
      showAlert("Please fix the highlighted validation errors before submitting.", "error");
      const firstInvalid = form.querySelector('[aria-invalid="true"], .error-msg:not(:empty)');
      if (firstInvalid && typeof firstInvalid.focus === "function" && firstInvalid.tagName !== "P") {
        firstInvalid.focus();
      }
      return;
    }

    const record = {
      studentId: studentIdInput.value.trim(),
      studentName: studentNameInput.value.trim(),
      email: studentEmailInput.value.trim(),
      phoneNumber: phoneInput.value.trim(),
      gender: getSelectedGender(),
      department: departmentSelect.value,
      skills: getSelectedSkills(),
      dob: dobInput.value,
      admissionDate: admissionDateInput.value,
      address: addressInput.value.trim()
    };

    isSaving = true;
    submitBtn.disabled = true;
    const isEditing = Boolean(editingStudentId);
    submitBtn.textContent = isEditing ? "Updating..." : "Saving...";

    try {
      if (isEditing) {
        const updated = await updateStudent(editingStudentId, record);
        students = students.map((s) => (s.studentId === editingStudentId ? updated : s));
        showAlert(
          `Updated student record for ${updated.studentName} (${updated.studentId}).`,
          "success"
        );
      } else {
        const created = await createStudent(record);
        students.unshift(created);
        showAlert(
          `Added student ${created.studentName} (${created.studentId}) successfully.`,
          "success"
        );
      }

      resetFormToCreateMode();
      renderStudents();
    } catch (error) {
      if (error && error.code === "23505") {
        setError("studentIdError", "This Student ID already exists.", studentIdInput);
        showAlert("A student with this Student ID already exists.", "error");
        studentIdInput.focus();
      } else {
        showAlert(error.message || "Failed to save student record.", "error");
      }
    } finally {
      isSaving = false;
      submitBtn.disabled = false;
      submitBtn.textContent = editingStudentId ? "Update Student" : "Add Student";
    }
  });

  cancelEditBtn.addEventListener("click", () => {
    hideAlert();
    resetFormToCreateMode();
  });

  resetBtn.addEventListener("click", () => {
    hideAlert();
    setTimeout(() => {
      editingStudentId = null;
      clearAllErrors();
      updateAddressCounter();
      formHeading.textContent = "Add New Student";
      submitBtn.textContent = "Add Student";
      formModeBadge.hidden = true;
      cancelEditBtn.hidden = true;
    }, 0);
  });

  searchInput.addEventListener("input", renderStudents);
  filterDepartment.addEventListener("change", renderStudents);

  syncAuthView();
})();
