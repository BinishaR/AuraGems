import hashlib
from datetime import datetime, timedelta
from jose import JWTError, jwt
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# ── Config ────────────────────────────────────────
SECRET_KEY   = "jewellery_ai_secret_key_2026"
ALGORITHM    = "HS256"
TOKEN_EXPIRY = 60 * 24  # 24 hours

# ✅ HTTPBearer — shows simple token paste box in Swagger
# removes all the OAuth2 form fields (client_id, client_secret etc)
http_bearer = HTTPBearer()


# ── Password Helpers ──────────────────────────────
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(plain: str, hashed: str) -> bool:
    return hashlib.sha256(plain.encode()).hexdigest() == hashed


# ── JWT Helpers ───────────────────────────────────
def create_token(data: dict) -> str:
    payload = data.copy()
    expire  = datetime.utcnow() + timedelta(minutes=TOKEN_EXPIRY)
    payload.update({"exp": expire})
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )


# ✅ Simple Bearer token dependency
# all protected routes use this
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer)
) -> dict:
    return decode_token(credentials.credentials)


def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer)
) -> dict:
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return payload