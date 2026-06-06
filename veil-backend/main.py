from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import legacy_router, router


app = FastAPI(
    title="Veil Runtime Security API",
    version="0.1.0",
    description="Runtime control layer for AI agent tool calls, policies, approvals, redaction, and audit.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(legacy_router)


@app.get("/")
def root() -> dict[str, str]:
    return {"service": "veil-runtime-security-api", "status": "ok"}
