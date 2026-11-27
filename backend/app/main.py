from fastapi import FastAPI
from sqlalchemy import text
from app.database import engine

app = FastAPI(title="Coastal Chain Intelligence API")


@app.get("/")
def home():
    return {"message": "Backend is running!"}


@app.get("/db-check")
def database_check():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {
            "database": "Connected successfully!",
            "test_result": result.scalar()
        }