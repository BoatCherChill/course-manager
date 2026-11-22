import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

os.makedirs("data", exist_ok=True) # создать папку data

db_file = "sqlite:///./data/catalog.db" #

# создать движок для подключения к БД
engine = create_engine(
    db_file, connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base() # родительский класс таблиц

# функция подключения БД
def get_db():
    db = SessionLocal() # открыть сессию
    try:
        yield db # подключить БД
    finally:
        db.close() # закрыть сессию