from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from app import schemas, models
from app.database import engine, get_db

models.Base.metadata.create_all(bind=engine) # создать таблицу

app = FastAPI(title="Course Catalog API") # создать приложение
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# функция создания нового студента
@app.post("/students", response_model=schemas.StudentOut, status_code=201)
def create_student(data: schemas.StudentCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Student).filter(models.Student.email == data.email).first()  # найти запись с таким же email в БД
    if existing:
        raise HTTPException(400, "Студент с таким email уже существует")

    new_student = models.Student(name=data.name, email=data.email) # создать объект
    db.add(new_student) # добавить запись
    db.commit() # сохранить данные в БД
    db.refresh(new_student) # обновить запись для добавления id
    return new_student

# функция вывода всех студентов
@app.get("/students", response_model=List[schemas.StudentOut])
def list_students(db: Session = Depends(get_db)):
    return db.query(models.Student).all()

# найти студента по email
@app.get("/students/by-email/{email}", response_model=schemas.StudentOut)
def get_student_by_email(email: str, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.email == email).first()
    if not student:
        raise HTTPException(404, "Студент с таким email не найден")
    return student

# функция вывода студента по id
@app.get("/students/{student_id}", response_model=schemas.StudentOut)
def get_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(404, "Студент не найден")
    return student

# функция редактирования данных о студенте
@app.put("/students/{student_id}", response_model=schemas.StudentOut)
def update_student(student_id: int, data: schemas.StudentUpdate, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(404, "Студент не найден")

    # Проверка, что новый email не занят другим студентом
    if data.email != student.email:
        existing = db.query(models.Student).filter(models.Student.email == data.email).first()
        if existing:
            raise HTTPException(400, "Студент с таким email уже существует")

    student.name = data.name
    student.email = data.email
    db.commit()
    db.refresh(student)
    return student

# функция удаления студента
@app.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(404, "Студент не найден")

    db.delete(student) # удалить запись из БД
    db.commit() # сохранить данные в БД
    return None

# функция создания курса
@app.post("/courses", response_model=schemas.CourseOut, status_code=201)
def create_course(data: schemas.CourseCreate, db: Session = Depends(get_db)):
    # проверить, что курс с таким названием и преподавателем уже есть
    existing = db.query(models.Course).filter(
        models.Course.title == data.title,
        models.Course.teacher_name == data.teacher_name,
    ).first()
    if existing:
        raise HTTPException(400, "Курс с таким названием и преподавателем уже существует")

    new_course = models.Course(
        title=data.title,
        description=data.description,
        duration=data.duration,
        teacher_name=data.teacher_name
    )
    db.add(new_course)
    db.commit()
    db.refresh(new_course)
    return new_course


# функция вывода всех курсов
@app.get("/courses", response_model=List[schemas.CourseOut])
def get_courses(search: str | None = None, teacher: str | None = None, db: Session = Depends(get_db)):
    query = db.query(models.Course) # создать базовый запрос
    if search:
        query = query.filter(models.Course.title.ilike(f"%{search}%"))
    if teacher:
        query = query.filter(models.Course.teacher_name == teacher)
    return query.all() # вывести все записи

# функция вывода курса по id
@app.get("/courses/{course_id}", response_model=schemas.CourseOut)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Курс не найден")
    return course

# функция редактирования данных о курсе
@app.put("/courses/{course_id}", response_model=schemas.CourseOut)
def update_course(course_id: int, data: schemas.CourseUpdate, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Курс не найден")

    # Проверяем дубликат только если меняется название или преподаватель
    existing = db.query(models.Course).filter(
        models.Course.title == data.title,
        models.Course.teacher_name == data.teacher_name,
        models.Course.id != course_id
    ).first()
    if existing:
        raise HTTPException(400, "Курс с таким названием и преподавателем уже существует")

    course.title = data.title
    course.description = data.description
    course.duration = data.duration
    course.teacher_name = data.teacher_name

    db.commit() # сохранить данные в БД
    db.refresh(course) # обновить запись в БД
    return course

# функция удаления курса
@app.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Курс не найден")

    db.delete(course) # удалить запись из БД
    db.commit() # сохранить данные в БД
    return None

# функция создания записи студента на курс
@app.post("/courses/{course_id}/enroll/{student_id}", response_model=schemas.EnrollResult, status_code=201)
def enroll_student(course_id: int, student_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first() # найти курс в БД
    if not course:
        raise HTTPException(404, "Курс не найден")

    student = db.query(models.Student).filter(models.Student.id == student_id).first() # найти студента в БД
    if not student:
        raise HTTPException(404, "Студент не найден")

    new_enrollment = models.Enrollment(course_id=course_id, student_id=student_id) # создать объект
    db.add(new_enrollment) # добавить запись в БД

    try:
        db.commit() # сохранить данные в БД
    except IntegrityError:
        db.rollback() # откатить изменение в БД
        raise HTTPException(400, "Студент уже записан на этот курс")

    return {"status": "ok", "message": "Студент успешно записан на курс"}

# функция вывода всех студентов курса по id курса
@app.get("/courses/{course_id}/students", response_model=List[schemas.StudentOut])
def course_students(course_id: int, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(404, "Курс не найден")

    return [enrollment.student for enrollment in course.enrollments]

# функция вывода всех курсов студента по id студента
@app.get("/students/{student_id}/courses", response_model=List[schemas.CourseOut])
def student_courses(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(404, "Студент не найден")

    return [enrollment.course for enrollment in student.enrollments]

# функция удаления записи студента на курс
@app.delete("/courses/{course_id}/enroll/{student_id}", status_code=204)
def unenroll_student(course_id: int, student_id: int, db: Session = Depends(get_db)):
    enrollment = db.query(models.Enrollment).filter(
        models.Enrollment.course_id == course_id,
        models.Enrollment.student_id == student_id
    ).first()

    if not enrollment:
        raise HTTPException(404, "Запись не найдена")

    db.delete(enrollment)
    db.commit() # сохранить данные в БД
    return None

# функция создания отчета
@app.get("/enrollments")
def list_enrollments(db: Session = Depends(get_db)):
    return [
        {"course_id": e.course_id, "student_id": e.student_id}
        for e in db.query(models.Enrollment).all()
    ]

# Корневой эндпоинт для основного сервиса
@app.get("/")
def read_root():
    return {
        "message": "Добро пожаловать в API Каталога курсов!",
        "documentation": "Перейдите по адресу /docs для просмотра Swagger UI"
    }