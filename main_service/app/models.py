from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)

    enrollments = relationship("Enrollment", back_populates="student", cascade="all, delete-orphan")
class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String, index=True)
    duration = Column(Integer, index=True)
    teacher_name = Column(String, index=True)

    # Связь со списком записей
    enrollments = relationship("Enrollment", back_populates="course", cascade="all, delete-orphan")

    # Запрет на дублирование пары "название и преподаватель"
    __table_args__ = (
        UniqueConstraint("title", "teacher_name", name="uq_course_title_teacher"),
    )

class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)

    course = relationship("Course", back_populates="enrollments")
    student = relationship("Student", back_populates="enrollments")

    # Запрет на дублирование записи (один студент = один курс)
    __table_args__ = (
        UniqueConstraint("course_id", "student_id", name="uq_course_student"),
    )