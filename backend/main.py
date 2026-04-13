# import os
# from fastapi import FastAPI
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.staticfiles import StaticFiles
# from fastapi.openapi.utils import get_openapi

# from backend.routers import auth_router
# from backend.routers import jewellery_router
# from backend.routers import ai_router
# from backend.routers import orders_router
# from backend.routers import payment_router
# from backend.routers import user_router
# from backend.routers import admin_router
# # from backend.routers.cart_router import router as cart_router


# # ── App ───────────────────────────────────────────
# app = FastAPI(
#     title="AI Jewellery System",
#     version="1.0.0",
#     description="AI-based Jewellery Recommendation & Virtual Try-On",
#     docs_url="/docs",
#     redoc_url="/redoc"
# )

# # ── CORS ──────────────────────────────────────────
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "http://localhost:5173",   # React Vite
#         "http://localhost:3000",   # React CRA fallback
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )


# app.mount(
#     "/data/jewellery",
#     StaticFiles(directory=os.path.join(os.getcwd(), "data", "jewellery")),
#     name="images"
# )
# app.mount(
#     "/output",
#     StaticFiles(directory=os.path.join(os.getcwd(), "output")),
#     name="output"
# )

# # ── Routers ───────────────────────────────────────
# app.include_router(auth_router.router)
# app.include_router(jewellery_router.router)
# app.include_router(ai_router.router)
# app.include_router(orders_router.router)
# app.include_router(payment_router.router)
# app.include_router(user_router.router)
# app.include_router(admin_router.router)
# # app.include_router(cart_router)

# # ── Health Check ──────────────────────────────────
# @app.get("/")
# def root():
#     return {
#         "status":  "✅ Running",
#         "message": "AI Jewellery API is live",
#         "docs":    "http://localhost:8000/docs"
#     }

# # ── Custom OpenAPI Schema ─────────────────────────
# def custom_openapi():
#     if app.openapi_schema:
#         return app.openapi_schema

#     schema = get_openapi(
#         title=app.title,
#         version=app.version,
#         description=app.description,
#         routes=app.routes,
#     )

#     schema["components"]["securitySchemes"] = {
#         "BearerAuth": {
#             "type":         "http",
#             "scheme":       "bearer",
#             "bearerFormat": "JWT",
#             "description":  "Paste your JWT token here (from /api/auth/login response)"
#         }
#     }

#     public_paths = ["/api/auth/login", "/api/auth/register", "/"]

#     for path, path_item in schema.get("paths", {}).items():
#         if path not in public_paths:
#             for method_item in path_item.values():
#                 if isinstance(method_item, dict):
#                     method_item["security"] = [{"BearerAuth": []}]

#     app.openapi_schema = schema
#     return app.openapi_schema

# app.openapi = custom_openapi

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.openapi.utils import get_openapi

from backend.routers import auth_router
from backend.routers import jewellery_router
from backend.routers import ai_router
from backend.routers import orders_router
from backend.routers import payment_router
from backend.routers import user_router
from backend.routers import admin_router
from backend.routers.cart_router import router as cart_router

# ── App ───────────────────────────────────────────
app = FastAPI(
    title="AI Jewellery System",
    version="1.0.0",
    description="AI-based Jewellery Recommendation & Virtual Try-On",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ── CORS ──────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/data/jewellery",
    StaticFiles(directory=os.path.join(os.getcwd(), "data", "jewellery")),
    name="images"
)
app.mount(
    "/output",
    StaticFiles(directory=os.path.join(os.getcwd(), "output")),
    name="output"
)

# ── Routers ───────────────────────────────────────
app.include_router(auth_router.router)
app.include_router(jewellery_router.router)
app.include_router(ai_router.router)
app.include_router(orders_router.router)
app.include_router(payment_router.router)
app.include_router(user_router.router)
app.include_router(admin_router.router)
app.include_router(cart_router)

# ── Health Check ──────────────────────────────────
@app.get("/")
def root():
    return {
        "status":  "✅ Running",
        "message": "AI Jewellery API is live",
        "docs":    "http://localhost:8000/docs"
    }

# ── Custom OpenAPI Schema ─────────────────────────
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type":         "http",
            "scheme":       "bearer",
            "bearerFormat": "JWT",
            "description":  "Paste your JWT token here"
        }
    }
    public_paths = ["/api/auth/login", "/api/auth/register", "/"]
    for path, path_item in schema.get("paths", {}).items():
        if path not in public_paths:
            for method_item in path_item.values():
                if isinstance(method_item, dict):
                    method_item["security"] = [{"BearerAuth": []}]
    app.openapi_schema = schema
    return app.openapi_schema

app.openapi = custom_openapi