# backend/schemas.py

from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ── Auth ──────────────────────────────────────────
class RegisterRequest(BaseModel):
    name:     str
    email:    EmailStr
    password: str


class LoginRequest(BaseModel):
    email:    EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user_id:      int
    name:         str
    role:         str


# ── Jewellery ─────────────────────────────────────
class JewelleryResponse(BaseModel):
    id:          int
    name:        str
    category:    str
    style:       Optional[str]
    color:       Optional[str]
    weight_type: Optional[str]
    occasion:    Optional[str]
    material:    Optional[str]
    type:        Optional[str]
    price:       Optional[float]
    image_path:  str
    is_sold:     bool


class AddJewelleryRequest(BaseModel):
    name:        str
    category:    str
    style:       str
    color:       str
    weight_type: str
    occasion:    str
    material:    str
    type:        str
    price:       float
    image_path:  str


class UpdateJewelleryRequest(BaseModel):
    name:        Optional[str]   = None
    category:    Optional[str]   = None
    style:       Optional[str]   = None
    color:       Optional[str]   = None
    weight_type: Optional[str]   = None
    occasion:    Optional[str]   = None
    material:    Optional[str]   = None
    type:        Optional[str]   = None
    price:       Optional[float] = None
    image_path:  Optional[str]   = None
    is_sold:     Optional[bool]  = None

# ── Orders ────────────────────────────────────────
class CreateOrderRequest(BaseModel):
    jewellery_id: int


class OrderResponse(BaseModel):
    id:              int
    user_id:         int
    jewellery_id:    int
    amount:          float
    status:          str
    created_at:      datetime
    jewellery_name:  Optional[str]
    jewellery_image: Optional[str]


# ── Payment ───────────────────────────────────────
class EsewaVerifyRequest(BaseModel):
    data:     str   # base64 encoded response from eSewa
    order_id: int


# ── Admin ─────────────────────────────────────────
class UpdateOrderStatus(BaseModel):
    status: str  # confirmed / cancelled