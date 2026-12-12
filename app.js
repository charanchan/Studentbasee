(() => {
  "use strict";

  const STORAGE_KEY = "sms_students_v1";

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

  // DOM Elements
  const form = document.getElementById("studentForm");
  const formHeading = document.getElementById("formHeading");
  const formModeBadge = document.getElementById("formModeBadge");
  const formAlert = document.getElementById("formAlert");
  const submitBtn = document.getElementById("submitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const resetBtn = document.getElementById("resetBtn");

  const studentIdInput = document.getElementById("studentId");
  const studentNameInput = document.getElementById("studentName");
  const emailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phoneNumber");
  const departmentSelect = document.getElementById("department");
  const dobInput = document.getElementById("dob");
  const admissionDateInput = document.getElementById("admissionDate");
  const addressInput = document.getElementById("address");
  const addressCount = document.getElementById("addressCount");

  const searchInput = document.getElementById("searchInput");
  const filterDepartment = document.getElementById("filterDepartment");
  const studentTableBody = document.getElementById("studentTableBody");
  const tableWrapper = document.getElementById("tableWrapper");
  const emptyState = document.getElementById("emptyState");
  const recordsSubtitle = document.getElementById("recordsSubtitle");
  const statTotal = document.getElementById("statTotal");
  const statDepartments = document.getElementById("statDepartments");

  let students = loadStudents();
  let editingStudentId = null;

  // Set native max on Date of Birth to today
  const todayISO = new Date().toISOString().split("T")[0];
  dobInput.max = todayISO;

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

  function saveStudents() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function showAlert(message, type) {
    formAlert.textContent = message;
    formAlert.className = `form-alert ${type}`;
    formAlert.hidden = false;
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
      emailInput,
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

  // Field-level validators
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
    const val = emailInput.value.trim();
    if (!val) {
      setError("emailError", "Email address is required.", emailInput);
      return false;
    }
    if (emailInput.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
      setError("emailError", "Enter a valid email address (e.g. name@domain.com).", emailInput);
      return false;
    }
    setError("emailError", "", emailInput);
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
    formHeading.textContent = "Register Student";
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
    emailInput.value = student.email;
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
    el.textContent = text;
    return el;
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
        students.length === 0
          ? "No student records yet"
          : "0 matching records";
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

      // Column 1: Student ID, Name, Gender
      const tdIdentity = document.createElement("td");
      tdIdentity.appendChild(createTextEl("span", "student-id-tag", student.studentId));
      tdIdentity.appendChild(createTextEl("p", "student-name", student.studentName));
      tdIdentity.appendChild(createTextEl("p", "meta-line", `Gender: ${student.gender}`));

      // Column 2: Email & Phone
      const tdContact = document.createElement("td");
      tdContact.appendChild(createTextEl("p", "student-name", student.email));
      tdContact.appendChild(createTextEl("p", "meta-line", `Phone: ${student.phoneNumber}`));

      // Column 3: Department & Dates
      const tdAcademic = document.createElement("td");
      tdAcademic.appendChild(createTextEl("span", "dept-badge", student.department));
      tdAcademic.appendChild(createTextEl("p", "meta-line", `DOB: ${formatDate(student.dob)}`));
      tdAcademic.appendChild(
        createTextEl("p", "meta-line", `Admitted: ${formatDate(student.admissionDate)}`)
      );

      // Column 4: Skills & Address
      const tdExtra = document.createElement("td");
      const skillsContainer = document.createElement("div");
      skillsContainer.className = "skills-list";
      student.skills.forEach((skill) => {
        skillsContainer.appendChild(createTextEl("span", "skill-chip", skill));
      });
      tdExtra.appendChild(skillsContainer);
      tdExtra.appendChild(createTextEl("p", "meta-line", student.address));

      // Column 5: Actions
      const tdActions = document.createElement("td");
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";

      const editBtn = createTextEl("button", "btn btn-secondary btn-sm", "Edit");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => populateFormForEdit(student));

      const deleteBtn = createTextEl("button", "btn btn-danger-outline btn-sm", "Delete");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", () => {
        students = students.filter((s) => s.studentId !== student.studentId);
        if (editingStudentId === student.studentId) {
          resetFormToCreateMode();
        }
        saveStudents();
        renderStudents();
        showAlert(`Deleted record for ${student.studentName} (${student.studentId}).`, "success");
      });

      actionsWrap.appendChild(editBtn);
      actionsWrap.appendChild(deleteBtn);
      tdActions.appendChild(actionsWrap);

      tr.append(tdIdentity, tdContact, tdAcademic, tdExtra, tdActions);
      fragment.appendChild(tr);
    });

    studentTableBody.appendChild(fragment);
  }

  // Prevent scientific notation / sign characters in numeric phone input
  phoneInput.addEventListener("keydown", (event) => {
    if (["e", "E", "+", "-", "."].includes(event.key)) {
      event.preventDefault();
    }
  });

  // Live validation feedback
  studentIdInput.addEventListener("input", validateStudentId);
  studentNameInput.addEventListener("input", validateStudentName);
  emailInput.addEventListener("input", validateEmail);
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

  form.addEventListener("submit", (event) => {
    event.preventDefault();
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
      email: emailInput.value.trim(),
      phoneNumber: phoneInput.value.trim(),
      gender: getSelectedGender(),
      department: departmentSelect.value,
      skills: getSelectedSkills(),
      dob: dobInput.value,
      admissionDate: admissionDateInput.value,
      address: addressInput.value.trim()
    };

    if (editingStudentId) {
      students = students.map((s) => (s.studentId === editingStudentId ? record : s));
      showAlert(`Updated student record for ${record.studentName} (${record.studentId}).`, "success");
    } else {
      students.unshift(record);
      showAlert(`Added student ${record.studentName} (${record.studentId}) successfully.`, "success");
    }

    saveStudents();
    resetFormToCreateMode();
    renderStudents();
  });

  cancelEditBtn.addEventListener("click", () => {
    hideAlert();
    resetFormToCreateMode();
  });

  resetBtn.addEventListener("click", () => {
    hideAlert();
    // Allow native reset to clear fields first, then clear state
    setTimeout(() => {
      editingStudentId = null;
      clearAllErrors();
      updateAddressCounter();
      formHeading.textContent = "Register Student";
      submitBtn.textContent = "Add Student";
      formModeBadge.hidden = true;
      cancelEditBtn.hidden = true;
    }, 0);
  });

  searchInput.addEventListener("input", renderStudents);
  filterDepartment.addEventListener("change", renderStudents);

  // Initial render
  updateAddressCounter();
  renderStudents();
})();
