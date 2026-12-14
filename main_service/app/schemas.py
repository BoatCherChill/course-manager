from pydantic import BaseModel, Field, EmailStr, StrictInt

# схема создания студента
class StudentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr

# схема обновления студента
class StudentUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr

# схема вывода студента
class StudentOut(StudentCreate):
    id: int
    class Config:
        from_attributes = True

# схема обновления курса
class CourseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1, max_length=1000)
    duration: StrictInt = Field(gt=0)
    teacher_name: str = Field(min_length=1, max_length=100)

# схема вывода курса
class CourseOut(CourseCreate):
    id: int
    class Config:
        from_attributes = True

# схема обновления курса
class CourseUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1, max_length=1000)
    duration: StrictInt = Field(gt=0)
    teacher_name: str = Field(min_length=1, max_length=100)

# схема записи студента на курс
class EnrollResult(BaseModel):
    status: str
    message: str