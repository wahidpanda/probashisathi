from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, model_validator
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.services import auth as auth_service
from app.services.account_delete import delete_user_account

router = APIRouter()


class MagicLinkRequest(BaseModel):
    email: EmailStr


class MagicLinkVerify(BaseModel):
    email: EmailStr
    token: str | None = None
    code: str | None = None

    @model_validator(mode="after")
    def require_token_or_code(self):
        if not self.token and not self.code:
            raise ValueError("Provide token or code")
        if self.code:
            digits = "".join(ch for ch in self.code if ch.isdigit())
            if len(digits) != 6:
                raise ValueError("Code must be 6 digits")
            self.code = digits
        return self


class MagicLinkResponse(BaseModel):
    message: str
    magic_link: str
    login_code: str
    expires_in_minutes: int


class NgoRegister(BaseModel):
    email: EmailStr
    password: str


class NgoLogin(BaseModel):
    email: EmailStr
    password: str


class TelegramLinkResponse(BaseModel):
    code: str


class UserMeResponse(BaseModel):
    id: str
    email: str | None
    public_uid: str | None
    display_name: str | None
    telegram_linked: bool
    language: str
    telegram_bot_username: str | None = None


@router.post("/magic-link", response_model=MagicLinkResponse)
def magic_link(body: MagicLinkRequest, db: Annotated[Session, Depends(get_db)]):
    data = auth_service.request_magic_link(db, body.email)
    return MagicLinkResponse(message="Login link created", **data)


@router.post("/verify")
def verify(body: MagicLinkVerify, db: Annotated[Session, Depends(get_db)]):
    user = auth_service.verify_magic_link(db, body.email, token=body.token, code=body.code)
    if not user:
        raise HTTPException(400, "Invalid or expired link")
    auth_service.ensure_public_uid(db, user)
    token = auth_service.create_access_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "public_uid": user.public_uid,
        "email": user.email,
    }


@router.get("/me", response_model=UserMeResponse)
def me(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    from app.config import get_settings

    auth_service.ensure_public_uid(db, user)
    settings = get_settings()
    return UserMeResponse(
        id=user.id,
        email=user.email,
        public_uid=user.public_uid,
        display_name=user.display_name,
        telegram_linked=bool(user.telegram_id),
        language=user.language,
        telegram_bot_username=settings.telegram_bot_username or None,
    )


@router.delete("/me")
def delete_me(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    delete_user_account(db, user)
    return {"deleted": True}


@router.post("/ngo/register")
def ngo_register(body: NgoRegister, db: Annotated[Session, Depends(get_db)]):
    user = auth_service.register_ngo(db, body.email, body.password)
    return {"id": user.id, "email": user.email}


@router.post("/ngo/login")
def ngo_login(body: NgoLogin, db: Annotated[Session, Depends(get_db)]):
    user = auth_service.login_ngo(db, body.email, body.password)
    if not user:
        raise HTTPException(401, "Invalid credentials")
    return {"access_token": auth_service.create_access_token(user.id), "token_type": "bearer"}


@router.post("/telegram/link-code", response_model=TelegramLinkResponse)
def telegram_link_code(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    code = auth_service.create_telegram_link_code(db, user)
    return TelegramLinkResponse(code=code)


@router.post("/consent")
def consent(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    from datetime import datetime

    user.consent_at = datetime.utcnow()
    db.commit()
    return {"consented": True}