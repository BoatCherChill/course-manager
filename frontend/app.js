const API_URL = "http://localhost:8000";
const REPORT_URL = "http://localhost:8001/report";

let allStudents = [];
let allCourses = [];
let allEnrollments = [];

// ЗАГРУЗКА ДАННЫХ

// Функция загрузки всех данных с сервера (студенты, курсы, записи)
async function loadData() {
    try {
        const studentsRes = await fetch(`${API_URL}/students`);
        allStudents = await studentsRes.json();
        renderStudents();
        renderStudentSelects();

        const coursesRes = await fetch(`${API_URL}/courses`);
        allCourses = await coursesRes.json();

        renderCourseFilters();
        renderCourses();
        renderCourseSelects();

        await loadEnrollments();
    } catch (e) {
        alert("Ошибка загрузки данных. Проверьте, что сервер запущен.");
        console.error(e);
    }
}

// СТУДЕНТЫ

// Функция отрисовки таблицы студентов
function renderStudents() {
    const studentsTable = document.querySelector("#students-table tbody");
    studentsTable.innerHTML = "";

    allStudents.forEach(s => {
        studentsTable.innerHTML += `
            <tr>
                <td>${s.id}</td>
                <td>${s.name}</td>
                <td>${s.email}</td>
                <td>
                    <button class="edit-btn" onclick="startEditStudent(${s.id})">Ред.</button>
                    <button class="delete-btn" onclick="deleteStudent(${s.id})">Удалить</button>
                </td>
            </tr>`;
    });
}

// Функция перехода в режим редактирования студента (id)
function startEditStudent(id) {
    const student = allStudents.find(s => s.id === id);
    if (!student) return;

    document.getElementById("student-id").value = student.id;
    document.getElementById("student-name").value = student.name;
    document.getElementById("student-email").value = student.email;

    document.getElementById("student-submit-btn").innerText = "Сохранить изменения";
    document.getElementById("student-cancel-btn").style.display = "inline-block";
}

// Функция отмены редактирования студента и очистки формы
function cancelStudentEdit() {
    document.getElementById("student-id").value = "";
    document.getElementById("student-name").value = "";
    document.getElementById("student-email").value = "";

    document.getElementById("student-submit-btn").innerText = "Добавить студента";
    document.getElementById("student-cancel-btn").style.display = "none";
}

// Функция сохранения студента (создание или обновление)
async function saveStudent() {
    const submitBtn = document.getElementById("student-submit-btn");
    const cancelBtn = document.getElementById("student-cancel-btn");

    const id = document.getElementById("student-id").value;
    const name = document.getElementById("student-name").value.trim();
    const email = document.getElementById("student-email").value.trim();

    if (!name) {
        alert("Введите имя студента");
        return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        alert("Введите корректный email, например ivan@example.com");
        return;
    }

    submitBtn.disabled = true;
    cancelBtn.disabled = true;
    const originalText = submitBtn.innerText;
    submitBtn.innerText = id ? "Сохранение..." : "Добавление...";

    try {
        let res;
        if (id) {
            res = await fetch(`${API_URL}/students/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email })
            });
        } else {
            res = await fetch(`${API_URL}/students`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email })
            });
        }

        if (res.ok) {
            cancelStudentEdit();
            await loadData();
            refreshReportIfVisible();
        } else {
            const err = await res.json();
            alert("Ошибка: " + (err.detail || "Неизвестная ошибка"));
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        submitBtn.disabled = false;
        cancelBtn.disabled = false;
        submitBtn.innerText = originalText;
    }
}

// Функция удаления студента (id)
async function deleteStudent(id) {
    if (!confirm("Удалить студента?")) return;

    const btn = event?.target;
    if (btn) btn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/students/${id}`, { method: "DELETE" });
        if (res.ok) {
            await loadData();
            refreshReportIfVisible();
        } else {
            alert("Не удалось выполнить удаление");
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        if (btn) btn.disabled = false;
    }
}

// КУРСЫ

// Функция отрисовки таблицы курсов с учётом фильтров
function renderCourses() {
    const search = document.getElementById("search-input").value;
    const teacher = document.getElementById("teacher-input").value;

    const coursesTable = document.querySelector("#courses-table tbody");
    coursesTable.innerHTML = "";

    // Фильтрация по выбранному названию и преподавателю
    const filtered = allCourses.filter(c =>
        (!search || c.title === search) &&
        (!teacher || c.teacher_name === teacher)
    );

    if (filtered.length === 0) {
        coursesTable.innerHTML = `<tr><td colspan="6">Курсы не найдены</td></tr>`;
        return;
    }

    filtered.forEach(c => {
        coursesTable.innerHTML += `
            <tr>
                <td>${c.id}</td>
                <td>${c.title}</td>
                <td>${c.description}</td>
                <td>${c.duration}</td>
                <td>${c.teacher_name}</td>
                <td>
                    <button class="edit-btn" onclick="startEditCourse(${c.id})">Ред.</button>
                    <button class="delete-btn" onclick="deleteCourse(${c.id})">Удалить</button>
                </td>
            </tr>`;
    });
}

// Функция заполнения выпадающих списков фильтров курсов
function renderCourseFilters() {
    const searchSelect = document.getElementById("search-input");
    const teacherSelect = document.getElementById("teacher-input");

    // Сохраняем текущие выбранные значения
    const currentSearch = searchSelect.value;
    const currentTeacher = teacherSelect.value;

    // Получаем уникальные названия и преподавателей
    const uniqueTitles = [...new Set(allCourses.map(c => c.title))].sort();
    const uniqueTeachers = [...new Set(allCourses.map(c => c.teacher_name))].sort();

    searchSelect.innerHTML = '<option value="">Все названия</option>' +
        uniqueTitles.map(t => `<option value="${t}">${t}</option>`).join('');

    teacherSelect.innerHTML = '<option value="">Все преподаватели</option>' +
        uniqueTeachers.map(t => `<option value="${t}">${t}</option>`).join('');

    // Восстанавливаем выбранные значения
    if (currentSearch) searchSelect.value = currentSearch;
    if (currentTeacher) teacherSelect.value = currentTeacher;
}

// Функция перехода в режим редактирования курса (id)
function startEditCourse(id) {
    const course = allCourses.find(c => c.id === id);
    if (!course) return;

    document.getElementById("course-id").value = course.id;
    document.getElementById("course-title").value = course.title;
    document.getElementById("course-desc").value = course.description;
    document.getElementById("course-duration").value = course.duration;
    document.getElementById("course-teacher").value = course.teacher_name;

    document.getElementById("course-submit-btn").innerText = "Сохранить изменения";
    document.getElementById("course-cancel-btn").style.display = "inline-block";
}

// Функция отмены редактирования курса и очистки формы
function cancelCourseEdit() {
    document.getElementById("course-id").value = "";
    document.getElementById("course-title").value = "";
    document.getElementById("course-desc").value = "";
    document.getElementById("course-duration").value = "";
    document.getElementById("course-teacher").value = "";

    document.getElementById("course-submit-btn").innerText = "Добавить курс";
    document.getElementById("course-cancel-btn").style.display = "none";
}

// Функция сохранения курса (создание или обновление)
async function saveCourse() {
    const submitBtn = document.getElementById("course-submit-btn");
    const cancelBtn = document.getElementById("course-cancel-btn");

    const id = document.getElementById("course-id").value;
    const title = document.getElementById("course-title").value.trim();
    const description = document.getElementById("course-desc").value.trim();
    const durationStr = document.getElementById("course-duration").value.trim();
    const teacher_name = document.getElementById("course-teacher").value.trim();

    if (!title) {
        alert("Введите название курса");
        return;
    }
    if (!description) {
        alert("Введите описание курса");
        return;
    }
    if (!durationStr) {
        alert("Введите длительность");
        return;
    }
    if (!/^\d+$/.test(durationStr) || Number(durationStr) < 1) {
        alert("Длительность должна быть целым положительным числом (только цифры)");
        return;
    }
    const duration = Number(durationStr);

    if (!teacher_name) {
        alert("Введите имя преподавателя");
        return;
    }

    submitBtn.disabled = true;
    cancelBtn.disabled = true;
    const originalText = submitBtn.innerText;
    submitBtn.innerText = id ? "Сохранение..." : "Добавление...";

    try {
        let res;
        if (id) {
            res = await fetch(`${API_URL}/courses/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, description, duration, teacher_name })
            });
        } else {
            res = await fetch(`${API_URL}/courses`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, description, duration, teacher_name })
            });
        }

        if (res.ok) {
            cancelCourseEdit();
            await loadData();
            refreshReportIfVisible();
        } else {
            const err = await res.json();
            let msg = "Ошибка";
            if (typeof err.detail === "string") msg = err.detail;
            else if (Array.isArray(err.detail)) msg = err.detail[0]?.msg || msg;
            alert("Ошибка: " + msg);
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        submitBtn.disabled = false;
        cancelBtn.disabled = false;
        submitBtn.innerText = originalText;
    }
}

// Функция удаления курса (id)
async function deleteCourse(id) {
    if (!confirm("Удалить курс?")) return;

    const btn = event?.target;
    if (btn) btn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/courses/${id}`, { method: "DELETE" });
        if (res.ok) {
            await loadData();
            refreshReportIfVisible();
        } else {
            alert("Не удалось выполнить удаление");
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        if (btn) btn.disabled = false;
    }
}

// ЗАПИСИ НА КУРСЫ

// Функция заполнения выпадающих списков студентов
function renderStudentSelects() {
    const enrollSelect = document.getElementById("enroll-student");
    const current = enrollSelect.value;

    enrollSelect.innerHTML = '<option value="">— выберите студента —</option>' +
        allStudents.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
    if (current) enrollSelect.value = current;

    const filterStudent = document.getElementById("filter-student");
    const currentFilter = filterStudent.value;

    filterStudent.innerHTML = '<option value="">Все студенты</option>' +
        allStudents.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
    if (currentFilter) filterStudent.value = currentFilter;
}

// Функция заполнения выпадающих списков курсов
function renderCourseSelects() {
    const enrollSelect = document.getElementById("enroll-course");
    const current = enrollSelect.value;

    enrollSelect.innerHTML = '<option value="">— выберите курс —</option>' +
        allCourses.map(c => `<option value="${c.id}">${c.title} (${c.teacher_name})</option>`).join('');
    if (current) enrollSelect.value = current;

    const filterCourse = document.getElementById("filter-course");
    const currentFilter = filterCourse.value;

    filterCourse.innerHTML = '<option value="">Все курсы</option>' +
        allCourses.map(c => `<option value="${c.id}">${c.title} (${c.teacher_name})</option>`).join('');
    if (currentFilter) filterCourse.value = currentFilter;
}

// Функция загрузки всех записей студентов на курсы
async function loadEnrollments() {
    try {
        const res = await fetch(`${API_URL}/enrollments`);
        const enrollments = await res.json();

        // Формируем удобный список для отображения в таблице
        allEnrollments = enrollments.map(e => {
            const course = allCourses.find(c => c.id === e.course_id);
            const student = allStudents.find(s => s.id === e.student_id);

            return {
                course_id: e.course_id,
                course_title: course ? course.title : "—",
                teacher_name: course ? course.teacher_name : "—",
                student_id: e.student_id,
                student_name: student ? student.name : "—",
                student_email: student ? student.email : "—"
            };
        });

        renderEnrollmentsTable();
    } catch (e) {
        console.error("Ошибка загрузки записей:", e);
    }
}

// Функция отрисовки таблицы записей с учётом фильтров
function renderEnrollmentsTable() {
    const studentId = document.getElementById("filter-student").value;
    const courseId = document.getElementById("filter-course").value;

    const table = document.querySelector("#enrollments-table tbody");

    // Фильтрация записей по выбранному студенту и курсу
    const visible = allEnrollments.filter(e =>
        (!studentId || String(e.student_id) === studentId) &&
        (!courseId || String(e.course_id) === courseId)
    );

    table.innerHTML = "";

    if (visible.length === 0) {
        table.innerHTML = `<tr><td colspan="4">Записей пока нет</td></tr>`;
        return;
    }

    visible.forEach(e => {
        table.innerHTML += `
            <tr>
                <td>${e.student_id}-${e.course_id}</td>
                <td>${e.student_name} — ${e.student_email}</td>
                <td>${e.course_title} — ${e.teacher_name}</td>
                <td>
                    <button class="delete-btn" onclick="unenrollStudent(${e.student_id}, ${e.course_id})">Удалить</button>
                </td>
            </tr>`;
    });
}

// Функция записи студента на курс
async function enrollStudent() {
    const studentId = document.getElementById("enroll-student").value;
    const courseId = document.getElementById("enroll-course").value;
    const btn = document.querySelector('button[onclick="enrollStudent()"]');

    if (!studentId || !courseId) {
        alert("Выберите студента и курс!");
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.innerText = "Запись...";
    }

    try {
        const res = await fetch(`${API_URL}/courses/${courseId}/enroll/${studentId}`, {
            method: "POST"
        });

        if (res.ok) {
            await loadData();
            refreshReportIfVisible();
        } else {
            const err = await res.json();
            alert("Ошибка: " + (err.detail || "Студент уже записан на этот курс"));
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerText = "Записать на курс";
        }
    }
}

// Функция отмены записи студента на курс (studentId, courseId)
async function unenrollStudent(studentId, courseId) {
    if (!confirm("Отменить запись?")) return;

    const btn = event?.target;
    if (btn) btn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/courses/${courseId}/enroll/${studentId}`, {
            method: "DELETE"
        });
        if (res.ok) {
            await loadData();
            refreshReportIfVisible();
        } else {
            alert("Не удалось выполнить удаление");
        }
    } catch (e) {
        alert("Ошибка сети. Проверьте, что сервер запущен.");
    } finally {
        if (btn) btn.disabled = false;
    }
}

// ОТЧЁТ

function refreshReportIfVisible() {
    const container = document.getElementById("report-container");
    // Если блок отчета виден на экране — обновляем его
    if (container.style.display === "block") {
        loadReport();
    }
}

// Функция загрузки и отображения отчёта о количестве студентов на курсах
async function loadReport() {
    const container = document.getElementById("report-container");
    const list = document.getElementById("report-list");

    container.style.display = "block";
    list.innerHTML = "<li>Загрузка...</li>";

    try {
        const res = await fetch(REPORT_URL);
        const data = await res.json();

        if (data.error) {
            list.innerHTML = `<li style="color:red;">${data.error}</li>`;
            return;
        }

        list.innerHTML = "";
        data.forEach(item => {
            list.innerHTML += `<li><b>${item.title}</b> (${item.teacher_name}) — студентов: ${item.students_count}</li>`;
        });
    } catch (e) {
        list.innerHTML = `<li style="color:red;">Ошибка сервиса отчетов</li>`;
    }
}

// Запуск приложения
loadData();