import os
from fastapi import FastAPI
import httpx
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Report Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAIN_SERVICE_URL = os.getenv("MAIN_SERVICE_URL", "http://localhost:8000")

@app.get("/report")
async def get_report():
    async with httpx.AsyncClient() as client:
        courses_res = await client.get(f"{MAIN_SERVICE_URL}/courses")
        enroll_res = await client.get(f"{MAIN_SERVICE_URL}/enrollments")
        courses_res.raise_for_status()
        enroll_res.raise_for_status()

    counts = {}
    for e in enroll_res.json():
        counts[e["course_id"]] = counts.get(e["course_id"], 0) + 1

    return [
        {"course_id": c["id"], "title": c["title"],
         "teacher_name": c["teacher_name"], "students_count": counts.get(c["id"], 0)}
        for c in courses_res.json()
    ]

# Корневой эндпоинт для сервиса отчётов
@app.get("/")
def read_root():
    return {
        "message": "Сервис отчетов работает.",
        "get_report": "Для получения отчета перейдите по адресу /report",
        "documentation": "Перейдите по адресу /docs для просмотра Swagger UI"
    }
