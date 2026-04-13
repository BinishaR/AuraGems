# import hmac
# import hashlib
# import base64
# import json
# import uuid
# import requests

# from fastapi import APIRouter, Depends, HTTPException
# from fastapi.responses import HTMLResponse
# from backend.database import execute_query
# from backend.auth import get_current_user

# router = APIRouter(prefix="/api/payment", tags=["Payment"])

# # ── eSewa Test Config ─────────────────────────────
# ESEWA_SECRET_KEY      = "8gBm/:&EnhH.1/q"
# ESEWA_PRODUCT_CODE    = "EPAYTEST"
# ESEWA_PAYMENT_URL     = "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
# ESEWA_VERIFY_URL      = "https://rc-epay.esewa.com.np/api/epay/transaction/status/"
# SUCCESS_URL           = "http://localhost:8000/api/payment/success"
# FAILURE_URL           = "http://localhost:8000/api/payment/failure"
# FRONTEND_URL          = "http://localhost:5173"


# def generate_signature(total_amount_str: str, transaction_uuid: str, product_code: str) -> str:
#     """
#     eSewa signature format — must match EXACTLY:
#     message = "total_amount={amount},transaction_uuid={uuid},product_code={code}"
#     """
#     message   = f"total_amount={total_amount_str},transaction_uuid={transaction_uuid},product_code={product_code}"
#     signature = hmac.new(
#         ESEWA_SECRET_KEY.encode(),
#         message.encode(),
#         hashlib.sha256
#     ).digest()
#     return base64.b64encode(signature).decode()


# @router.get("/initiate/{order_id}")
# def initiate_payment(
#     order_id: int,
#     user:     dict = Depends(get_current_user)
# ):
#     order = execute_query(
#         """SELECT o.*, j.name as jewellery_name
#            FROM orders o
#            JOIN jewellery_products j ON o.jewellery_id = j.id
#            WHERE o.id = %s AND o.user_id = %s""",
#         [order_id, user["user_id"]], fetch_one=True
#     )

#     if not order:
#         raise HTTPException(status_code=404, detail="Order not found")

#     if order["status"] != "pending":
#         raise HTTPException(status_code=400, detail="Order already processed")

#     raw_amount = float(order["amount"])

#     # ✅ eSewa requires minimum NPR 10
#     # If price is too small (old USD prices not converted), use minimum
#     if raw_amount < 10:
#         raw_amount = 10.0

#     # ✅ format as exactly 2 decimal places — critical for signature match
#     total_amount_str = "{:.2f}".format(raw_amount)

#     transaction_uuid = f"{order_id}-{uuid.uuid4().hex[:8]}"

#     execute_query(
#         "UPDATE orders SET transaction_uuid = %s WHERE id = %s",
#         [transaction_uuid, order_id]
#     )

#     signature = generate_signature(total_amount_str, transaction_uuid, ESEWA_PRODUCT_CODE)

#     return {
#         "payment_url":             ESEWA_PAYMENT_URL,
#         # ✅ amount and total_amount MUST be identical strings
#         "amount":                  total_amount_str,
#         "tax_amount":              "0",
#         "total_amount":            total_amount_str,
#         "transaction_uuid":        transaction_uuid,
#         "product_code":            ESEWA_PRODUCT_CODE,
#         "product_service_charge":  "0",
#         "product_delivery_charge": "0",
#         "success_url":             SUCCESS_URL,
#         "failure_url":             FAILURE_URL,
#         "signed_field_names":      "total_amount,transaction_uuid,product_code",
#         "signature":               signature,
#         "order_id":                order_id,
#         "jewellery_name":          order["jewellery_name"],
#     }


# @router.get("/success", response_class=HTMLResponse)
# def payment_success(data: str = None):

#     if not data:
#         return HTMLResponse(_redirect(FRONTEND_URL + "/dashboard?payment=failed"))

#     try:
#         # fix base64 padding
#         padding = 4 - len(data) % 4
#         if padding != 4:
#             data += "=" * padding

#         decoded    = base64.b64decode(data).decode()
#         esewa_data = json.loads(decoded)

#         transaction_uuid = esewa_data.get("transaction_uuid", "")
#         total_amount     = esewa_data.get("total_amount", "0")

#         # verify with eSewa server
#         verify_resp = requests.get(
#             ESEWA_VERIFY_URL,
#             params={
#                 "product_code":     ESEWA_PRODUCT_CODE,
#                 "transaction_uuid": transaction_uuid,
#                 "total_amount":     total_amount,
#             },
#             timeout=10
#         )

#         verify_data = verify_resp.json()
#         status      = verify_data.get("status", "")

#         if status == "COMPLETE":
#             order = execute_query(
#                 "SELECT * FROM orders WHERE transaction_uuid = %s",
#                 [transaction_uuid], fetch_one=True
#             )

#             if order:
#                 execute_query(
#                     "UPDATE orders SET status = 'confirmed' WHERE id = %s",
#                     [order["id"]]
#                 )
#                 execute_query(
#                     "UPDATE jewellery_products SET is_sold = TRUE WHERE id = %s",
#                     [order["jewellery_id"]]
#                 )

#             return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=success"))
#         else:
#             return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=failed"))

#     except Exception as e:
#         print(f"❌ Payment verification error: {e}")
#         return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=failed"))


# @router.get("/failure", response_class=HTMLResponse)
# def payment_failure():
#     return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=cancelled"))


# def _redirect(url: str) -> str:
#     return f"""<!DOCTYPE html>
#     <html>
#     <head>
#         <title>Redirecting...</title>
#         <meta http-equiv="refresh" content="0;url={url}">
#         <style>
#             body {{ background:#fff; display:flex; align-items:center;
#                    justify-content:center; min-height:100vh;
#                    font-family:sans-serif; color:#888; }}
#         </style>
#     </head>
#     <body>
#         <p>Redirecting...</p>
#         <script>window.location.href = "{url}";</script>
#     </body>
#     </html>"""


import hmac
import hashlib
import base64
import json
import uuid
import requests

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from backend.database import execute_query
from backend.auth import get_current_user

router = APIRouter(prefix="/api/payment", tags=["Payment"])

# ── eSewa Sandbox Config ──────────────────────────
ESEWA_SECRET_KEY   = "8gBm/:&EnhH.1/q"
ESEWA_PRODUCT_CODE = "EPAYTEST"
ESEWA_PAYMENT_URL  = "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
ESEWA_VERIFY_URL   = "https://rc-epay.esewa.com.np/api/epay/transaction/status/"
SUCCESS_URL        = "http://localhost:8000/api/payment/success"
FAILURE_URL        = "http://localhost:8000/api/payment/failure"
FRONTEND_URL       = "http://localhost:5173"


def generate_signature(total_amount_str: str, transaction_uuid: str, product_code: str) -> str:
    """
    eSewa v2 signature:
    message = "total_amount={amount},transaction_uuid={uuid},product_code={code}"
    """
    message   = f"total_amount={total_amount_str},transaction_uuid={transaction_uuid},product_code={product_code}"
    signature = hmac.new(
        ESEWA_SECRET_KEY.encode(),
        message.encode(),
        hashlib.sha256
    ).digest()
    return base64.b64encode(signature).decode()


def _build_payment_response(raw_amount: float, transaction_uuid: str) -> dict:
    """Shared helper — builds the payment params dict returned to frontend."""
    if raw_amount < 10:
        raw_amount = 10.0
    total_amount_str = "{:.2f}".format(raw_amount)
    signature = generate_signature(total_amount_str, transaction_uuid, ESEWA_PRODUCT_CODE)
    return {
        "payment_url":             ESEWA_PAYMENT_URL,
        "amount":                  total_amount_str,
        "tax_amount":              "0",
        "total_amount":            total_amount_str,
        "transaction_uuid":        transaction_uuid,
        "product_code":            ESEWA_PRODUCT_CODE,
        "product_service_charge":  "0",
        "product_delivery_charge": "0",
        "success_url":             SUCCESS_URL,
        "failure_url":             FAILURE_URL,
        "signed_field_names":      "total_amount,transaction_uuid,product_code",
        "signature":               signature,
    }


# ── Single item payment ───────────────────────────
@router.get("/initiate/{order_id}")
def initiate_payment(order_id: int, user: dict = Depends(get_current_user)):
    order = execute_query(
        """SELECT o.*, j.name as jewellery_name
           FROM orders o
           JOIN jewellery_products j ON o.jewellery_id = j.id
           WHERE o.id = %s AND o.user_id = %s""",
        [order_id, user["user_id"]], fetch_one=True
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order["status"] != "pending":
        raise HTTPException(status_code=400, detail="Order already processed")

    transaction_uuid = f"ord-{order_id}-{uuid.uuid4().hex[:8]}"

    execute_query(
        "UPDATE orders SET transaction_uuid = %s WHERE id = %s",
        [transaction_uuid, order_id]
    )

    params = _build_payment_response(float(order["amount"]), transaction_uuid)
    params["order_id"]        = order_id
    params["jewellery_name"]  = order["jewellery_name"]
    return params


# ── Group payment — total of all cart items ───────
@router.get("/initiate-group/{group_id}")
def initiate_group_payment(group_id: int, user: dict = Depends(get_current_user)):
    group = execute_query(
        "SELECT * FROM order_groups WHERE id = %s AND user_id = %s",
        [group_id, user["user_id"]], fetch_one=True
    )
    if not group:
        raise HTTPException(status_code=404, detail="Order group not found")
    if group["status"] not in ("pending",):
        raise HTTPException(status_code=400, detail="Group already processed")

    # prefix grp- so success handler can distinguish from single orders
    transaction_uuid = f"grp-{group_id}-{uuid.uuid4().hex[:8]}"

    execute_query(
        "UPDATE order_groups SET transaction_uuid = %s, status = 'payment_pending' WHERE id = %s",
        [transaction_uuid, group_id]
    )

    params = _build_payment_response(float(group["total_amount"]), transaction_uuid)
    params["group_id"] = group_id
    return params


# ── eSewa success callback ────────────────────────
@router.get("/success", response_class=HTMLResponse)
def payment_success(data: str = None):
    if not data:
        return HTMLResponse(_redirect(FRONTEND_URL + "/dashboard?payment=failed"))

    try:
        # fix base64 padding if needed
        padding = 4 - len(data) % 4
        if padding != 4:
            data += "=" * padding

        decoded    = base64.b64decode(data).decode()
        esewa_data = json.loads(decoded)

        transaction_uuid = esewa_data.get("transaction_uuid", "")
        total_amount     = esewa_data.get("total_amount", "0")

        # verify with eSewa
        verify_resp = requests.get(
            ESEWA_VERIFY_URL,
            params={
                "product_code":     ESEWA_PRODUCT_CODE,
                "transaction_uuid": transaction_uuid,
                "total_amount":     total_amount,
            },
            timeout=10
        )
        verify_data = verify_resp.json()

        if verify_data.get("status") == "COMPLETE":

            # ── GROUP payment ─────────────────────────
            if transaction_uuid.startswith("grp-"):
                group = execute_query(
                    "SELECT * FROM order_groups WHERE transaction_uuid = %s",
                    [transaction_uuid], fetch_one=True
                )
                if group:
                    # confirm the group itself
                    execute_query(
                        "UPDATE order_groups SET status = 'confirmed' WHERE id = %s",
                        [group["id"]]
                    )
                    # confirm every individual order in the group
                    execute_query(
                        "UPDATE orders SET status = 'confirmed' WHERE group_id = %s",
                        [group["id"]]
                    )
                    # mark all jewellery items as sold
                    orders_in_group = execute_query(
                        "SELECT jewellery_id FROM orders WHERE group_id = %s",
                        [group["id"]], fetch=True
                    )
                    for o in orders_in_group:
                        execute_query(
                            "UPDATE jewellery_products SET is_sold = TRUE WHERE id = %s",
                            [o["jewellery_id"]]
                        )

            # ── SINGLE payment ────────────────────────
            else:
                order = execute_query(
                    "SELECT * FROM orders WHERE transaction_uuid = %s",
                    [transaction_uuid], fetch_one=True
                )
                if order:
                    execute_query(
                        "UPDATE orders SET status = 'confirmed' WHERE id = %s",
                        [order["id"]]
                    )
                    execute_query(
                        "UPDATE jewellery_products SET is_sold = TRUE WHERE id = %s",
                        [order["jewellery_id"]]
                    )

            return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=success"))

        else:
            return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=failed"))

    except Exception as e:
        print(f"❌ Payment verification error: {e}")
        return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=failed"))


# ── eSewa failure callback ────────────────────────
@router.get("/failure", response_class=HTMLResponse)
def payment_failure():
    return HTMLResponse(_redirect(f"{FRONTEND_URL}/dashboard?payment=cancelled"))


# ── HTML redirect helper ──────────────────────────
def _redirect(url: str) -> str:
    return f"""<!DOCTYPE html>
<html>
<head>
    <title>Redirecting...</title>
    <meta http-equiv="refresh" content="0;url={url}">
    <style>
        body {{ background:#fff; display:flex; align-items:center;
               justify-content:center; min-height:100vh;
               font-family:sans-serif; color:#888; }}
    </style>
</head>
<body>
    <p>Redirecting...</p>
    <script>window.location.href = "{url}";</script>
</body>
</html>"""