const API_URL = "http://localhost:8000";
const REPORT_URL = "http://localhost:8001/report";

let allStudents = [];
let allCourses = [];
let allEnrollments = [];

// функция загрузки данных
async function loadData() {
    // Студенты
    const studentsRes = await fetch(`${API_URL}/students`);
    allStudents = await studentsRes.json();
    renderStudents();
    renderStudentSelects();

    // Курсы
    const coursesRes = await fetch(`${API_URL}/courses`);
    allCourses = await coursesRes.json();

    renderCourseFilters();
    renderCourses();
    renderCourseSelects();

    loadEnrollments();
}

// функция отрисовки таблицы студентов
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
                    <button class="edit-btn" onclick="startEditStudent(${s.id}, '${s.name}', '${s.email}')">Ред.</button>
                    <button class="delete-btn" onclick="deleteStudent(${s.id})">Удалить</button>
                </td>
            </tr>`;
    });
}

// функция отрисовки таблицы курсов
function renderCourses() {
    const search = document.getElementById("search-input").value;
    const teacher = document.getElementById("teacher-input").value;

    const coursesTable = document.querySelector("#courses-table tbody");
    coursesTable.innerHTML = "";

    allCourses
        .filter(c =>
            (!search || c.title === search) &&
            (!teacher || c.teacher_name === teacher)
        )
        .forEach(c => {
            coursesTable.innerHTML += `
            <tr>
                <td>${c.id}</td>
                <td>${c.title}</td>
                <td>${c.description}</td>
                <td>${c.duration}</td>
                <td>${c.teacher_name}</td>
                <td>
                    <button class="edit-btn" onclick="startEditCourse(${c.id}, '${c.title}', '${c.description}', ${c.duration}, '${c.teacher_name}')">Ред.</button>
                    <button class="delete-btn" onclick="deleteCourse(${c.id})">Удалить</button>
                </td>
            </tr>`;
        });
}

 // функция для заполнения выпадающих списков фильтров
function renderCourseFilters() {
    const searchSelect = document.getElementById("search-input");
    const teacherSelect = document.getElementById("teacher-input");

    // Запоминаем, что было выбрано, чтобы фильтр не сбрасывался при обновлении
    const currentSearch = searchSelect.value;
    const currentTeacher = teacherSelect.value;

    // Получаем уникальные названия и преподавателей из массива всех курсов
    const uniqueTitles = [...new Set(allCourses.map(c => c.title))].sort();
    const uniqueTeachers = [...new Set(allCourses.map(c => c.teacher_name))].sort();

    // Заполняем списки
    searchSelect.innerHTML = '<option value="">Все названия</option>' +
        uniqueTitles.map(t => `<option value="${t}">${t}</option>`).join('');

    teacherSelect.innerHTML = '<option value="">Все преподаватели</option>' +
        uniqueTeachers.map(t => `<option value="${t}">${t}</option>`).join('');

    // Восстанавливаем выбранные значения
    if (currentSearch) searchSelect.value = currentSearch;
    if (currentTeacher) teacherSelect.value = currentTeacher;
}


function renderStudentSelects() {
    // Выпадающий список в форме записи: "имя (email)"
    const enrollSelect = document.getElementById("enroll-student");
    const current = enrollSelect.value;
    enrollSelect.innerHTML = '<option value="">— выберите студента —</option>' +
        allStudents.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
    if (current) enrollSelect.value = current;

    // Фильтр записей "по студенту"
    const filterStudent = document.getElementById("filter-student");
    const currentFilter = filterStudent.value;
    filterStudent.innerHTML = '<option value="">Все студенты</option>' +
        allStudents.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
    if (currentFilter) filterStudent.value = currentFilter;
}

function renderCourseSelects() {
    // Список курсов в форме записи
    const enrollSelect = document.getElementById("enroll-course");
    const current = enrollSelect.value;
    enrollSelect.innerHTML = '<option value="">— выберите курс —</option>' +
        allCourses.map(c => `<option value="${c.id}">${c.title} (${c.teacher_name})</option>`).join('');
    if (current) enrollSelect.value = current;

    // Фильтр записей "по курсу"
    const filterCourse = document.getElementById("filter-course");
    const currentFilter = filterCourse.value;
    filterCourse.innerHTML = '<option value="">Все курсы</option>' +
        allCourses.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
    if (currentFilter) filterCourse.value = currentFilter;
}

// ═══ СТУДЕНТЫ ═══

function startEditStudent(id, name, email) {
    document.getElementById("student-id").value = id;
    document.getElementById("student-name").value = name;
    document.getElementById("student-email").value = email;

    document.getElementById("student-submit-btn").innerText = "Сохранить изменения";
    document.getElementById("student-cancel-btn").style.display = "inline-block";
}

function cancelStudentEdit() {
    document.getElementById("student-id").value = "";
    document.getElementById("student-name").value = "";
    document.getElementById("student-email").value = "";

    document.getElementById("student-submit-btn").innerText = "Добавить студента";
    document.getElementById("student-cancel-btn").style.display = "none";
}

async function saveStudent() {
    const id = document.getElementById("student-id").value;
    const name = document.getElementById("student-name").value;
    const email = document.getElementById("student-email").value;

    if (!name.trim() ) { alert("Введите имя студента"); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { alert("Введите корректный email, например ivan@example.com"); return; }

    if (id) {
        const res = await fetch(`${API_URL}/students/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email })
        });
        if (res.ok) { cancelStudentEdit(); loadData(); }
        else { const err = await res.json(); alert("Ошибка: " + (err.detail || "Неизвестная")); }
    } else {
        const res = await fetch(`${API_URL}/students`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email })
        });
        if (res.ok) { cancelStudentEdit(); loadData(); }
        else { const err = await res.json(); alert("Ошибка: " + (err.detail || "Неизвестная")); }
    }
}

async function deleteStudent(id) {
    if (!confirm("Удалить студента?")) return;
    const res = await fetch(`${API_URL}/students/${id}`, { method: "DELETE" });
    if (res.ok) loadData();
}

// ═══ КУРСЫ ═══

function startEditCourse(id, title, desc, dur, teacher) {
    document.getElementById("course-id").value = id;
    document.getElementById("course-title").value = title;
    document.getElementById("course-desc").value = desc;
    document.getElementById("course-duration").value = dur;
    document.getElementById("course-teacher").value = teacher;

    document.getElementById("course-submit-btn").innerText = "Сохранить изменения";
    document.getElementById("course-cancel-btn").style.display = "inline-block";
}

function cancelCourseEdit() {
    document.getElementById("course-id").value = "";
    document.getElementById("course-title").value = "";
    document.getElementById("course-desc").value = "";
    document.getElementById("course-duration").value = "";
    document.getElementById("course-teacher").value = "";

    document.getElementById("course-submit-btn").innerText = "Добавить курс";
    document.getElementById("course-cancel-btn").style.display = "none";
}

async function saveCourse() {
    const id = document.getElementById("course-id").value;
    const title = document.getElementById("course-title").value;
    const description = document.getElementById("course-desc").value;
    const duration = parseInt(document.getElementById("course-duration").value);
    const teacher_name = document.getElementById("course-teacher").value;

    if (!title.trim()) { alert("Введите название курса"); return; }
    if (!description.trim()) { alert("Введите описание курса"); return; }
    if (!duration || duration <= 0) { alert("Длительность должна быть числом больше нуля"); return; }
    if (!teacher_name.trim()) { alert("Введите имя преподавателя"); return; }

    if (id) {
        const res = await fetch(`${API_URL}/courses/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, description, duration, teacher_name })
        });
        if (res.ok) { cancelCourseEdit(); loadData(); }
        else {
            const err = await res.json();
            alert("Ошибка: " + (err.detail || "Неизвестная"));
        }
    } else {
        const res = await fetch(`${API_URL}/courses`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, description, duration, teacher_name })
        });
        if (res.ok) { cancelCourseEdit(); loadData(); }
        else {
            const err = await res.json();
            alert("Ошибка: " + (err.detail || "Неизвестная"));
        }

    }
}

async function deleteCourse(id) {
    if (!confirm("Удалить курс?")) return;
    const res = await fetch(`${API_URL}/courses/${id}`, { method: "DELETE" });
    if (res.ok) loadData();
}

// ═══ ЗАПИСИ ═══

async function loadEnrollments() {
    allEnrollments = [];
    for (let course of allCourses) {
        const res = await fetch(`${API_URL}/courses/${course.id}/students`);
        const students = await res.json();
        students.forEach(s => {
            allEnrollments.push({
                course_id: course.id, course_title: course.title,
                teacher_name: course.teacher_name,
                student_id: s.id, student_name: s.name, student_email: s.email
            });
        });
    }
    renderEnrollmentsTable();
}

function renderEnrollmentsTable() {
    const studentId = document.getElementById("filter-student").value;
    const courseId = document.getElementById("filter-course").value;

    const table = document.querySelector("#enrollments-table tbody");
    const visible = allEnrollments.filter(e =>
        (!studentId || String(e.student_id) === studentId) &&
        (!courseId || String(e.course_id) === courseId)
    );

    table.innerHTML = "";
    if (visible.length === 0) {
        table.innerHTML = "<tr><td colspan='4'>Записей пока нет</td></tr>";
        return;
    }
    visible.forEach(e => {
        table.innerHTML += `
            <tr>
                <td>${e.student_id}-${e.course_id}</td>
                <td>${e.student_name} — ${e.student_email}</td>
                <td>${e.course_title} — ${e.teacher_name}</td>
                <td><button class="delete-btn" onclick="unenrollStudent(${e.student_id}, ${e.course_id})">Удалить</button></td>
            </tr>`;
    });

}

async function enrollStudent() {
    const studentId = document.getElementById("enroll-student").value;
    const courseId = document.getElementById("enroll-course").value;
    if (!studentId || !courseId) { alert("Выберите студента и курс!"); return; }
    try {
        const res = await fetch(`${API_URL}/courses/${courseId}/enroll/${studentId}`, { method: "POST" });
        if (res.ok) { loadData(); }
        else { const err = await res.json(); alert("Ошибка: " + (err.detail || "Уже записан")); }
    } catch (e) { alert("Ошибка сети"); }
}

async function unenrollStudent(studentId, courseId) {
    if (!confirm("Отменить запись?")) return;
    const res = await fetch(`${API_URL}/courses/${courseId}/enroll/${studentId}`, { method: "DELETE" });
    if (res.ok) loadData();
}

// ═══ ОТЧЕТ ═══

async function loadReport() {
    const container = document.getElementById("report-container");
    const list = document.getElementById("report-list");
    container.style.display = "block";
    list.innerHTML = "<li>Загрузка...</li>";
    try {
        const res = await fetch(REPORT_URL);
        const data = await res.json();
        if (data.error) { list.innerHTML = `<li style="color:red;">${data.error}</li>`; return; }
        list.innerHTML = "";
        data.forEach(item => {
            list.innerHTML += `<li><b>${item.title}</b> (${item.teacher_name}) — студентов: ${item.students_count}</li>`;
        });
    } catch (e) { list.innerHTML = "<li style='color:red;'>Ошибка сервиса отчетов</li>"; }
}

loadData();
