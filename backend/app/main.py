from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.api.auth_routes import router as auth_router
from app.api.document_routes import router as document_router
from app.api.ask_routes import router as ask_router
from app.api.user_routes import router as user_router


@asynccontextmanager
async def lifespan(app):
    """Manage the application lifespan.

    Initializes the database tables on startup and yields control to the
    application. Cleanup logic can be added after the yield.

    Args:
        app: The FastAPI application instance.

    Yields:
        Control to the running application.
    """
    init_db()
    yield


app = FastAPI(title="EviVault-Assistant API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(document_router)
app.include_router(ask_router)
app.include_router(user_router)


@app.get("/health")
def health():
    """Return a simple health check response.

    Returns:
        A dict with status "ok" and the service name.
    """
    return {"status": "ok", "service": "EviVault-Assistant"}
