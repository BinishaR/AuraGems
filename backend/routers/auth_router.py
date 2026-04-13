from fastapi import APIRouter, HTTPException, status
from backend.database import execute_query
from backend.auth import hash_password, verify_password, create_token
from backend.schemas import RegisterRequest, LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register", response_model=TokenResponse)
def register(req: RegisterRequest):

    existing = execute_query(
        "SELECT id FROM users WHERE email = %s",
        [req.email], fetch_one=True
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    hashed  = hash_password(req.password)
    user_id = execute_query(
        "INSERT INTO users (name, email, password, role) VALUES (%s,%s,%s,'user')",
        [req.name, req.email, hashed]
    )

    token = create_token({
        "user_id": user_id,
        "email":   req.email,
        "name":    req.name,
        "role":    "user"
    })

    return TokenResponse(
        access_token=token,
        user_id=user_id,
        name=req.name,
        role="user"
    )


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest):

    user = execute_query(
        "SELECT * FROM users WHERE email = %s",
        [req.email], fetch_one=True
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email not found"
        )

    stored_password = user["password"]
    input_password  = req.password

    # ✅ Try 1 — plain text match (admin123 == admin123)
    if input_password == stored_password:
        # auto-hash for next time
        execute_query(
            "UPDATE users SET password = %s WHERE id = %s",
            [hash_password(input_password), user["id"]]
        )
        password_valid = True

    # ✅ Try 2 — hashed match
    elif verify_password(input_password, stored_password):
        password_valid = True

    else:
        password_valid = False

    if not password_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password"
        )

    token = create_token({
        "user_id": user["id"],
        "email":   user["email"],
        "name":    user["name"],
        "role":    user["role"]
    })

    return TokenResponse(
        access_token=token,
        user_id=user["id"],
        name=user["name"],
        role=user["role"]
    )