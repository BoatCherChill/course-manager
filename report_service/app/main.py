import os
from fastapi import FastAPI, HTTPException
import httpx
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Report Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAIN_SERVICE_URL = os.getenv("MAIN_SERVICE_URL", "http://localhost:8000")

@app.get("/report")
async def get_report():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            courses_res = await client.get(f"{MAIN_SERVICE_URL}/courses")
            enroll_res = await client.get(f"{MAIN_SERVICE_URL}/enrollments")
            courses_res.raise_for_status()
            enroll_res.raise_for_status()
    except httpx.RequestError:
        raise HTTPException(503, "Основной сервис недоступен")
    except httpx.HTTPStatusError:
        raise HTTPException(502, "Основной сервис вернул ошибку")

    counts = {}  # словарь курс-количество записей на курс
    for e in enroll_res.json():
        counts[e["course_id"]] = counts.get(e["course_id"], 0) + 1

    result = []
    for c in courses_res.json():
        c_id = c["id"]

        student_count = counts.get(c_id, 0)

        course_data = {
            "course_id": c_id,
            "title": c["title"],
            "teacher_name": c["teacher_name"],
            "students_count": student_count
        }
        result.append(course_data)


    return result


# Корневой эндпоинт для сервиса отчётов
@app.get("/")
def read_root():
    return {
        "message": "Сервис отчетов работает.",
        "get_report": "Для получения отчета перейдите по адресу /report",
        "documentation": "Перейдите по адресу /docs для просмотра Swagger UI"
    }
