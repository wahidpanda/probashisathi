from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, model_validator
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import NgoOrganization, User, UserRole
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


class NgoOrgRegister(BaseModel):
    organization_name: str
    email: EmailStr
    password: str
    description: str | None = None


class JoinNgoRequest(BaseModel):
    ngo_id: str


class NgoPublicItem(BaseModel):
    id: str
    name: str
    slug: str
    description: str | None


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
    role: str
    ngo_organization_id: str | None = None
    ngo_name: str | None = None
    needs_ngo_selection: bool = False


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
    org_name = None
    if user.ngo_organization_id:
        org = db.get(NgoOrganization, user.ngo_organization_id)
        org_name = org.name if org else None
    needs_ngo = user.role == UserRole.worker and not user.ngo_organization_id
    return {
        "access_token": token,
        "token_type": "bearer",
        "public_uid": user.public_uid,
        "email": user.email,
        "needs_ngo_selection": needs_ngo,
        "ngo_organization_id": user.ngo_organization_id,
        "ngo_name": org_name,
    }


@router.get("/me", response_model=UserMeResponse)
def me(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    from app.config import get_settings

    auth_service.ensure_public_uid(db, user)
    settings = get_settings()
    org_name = None
    if user.ngo_organization_id:
        org = db.get(NgoOrganization, user.ngo_organization_id)
        org_name = org.name if org else None
    return UserMeResponse(
        id=user.id,
        email=user.email,
        public_uid=user.public_uid,
        display_name=user.display_name,
        telegram_linked=bool(user.telegram_id),
        language=user.language,
        telegram_bot_username=settings.telegram_bot_username or None,
        role=user.role.value,
        ngo_organization_id=user.ngo_organization_id,
        ngo_name=org_name,
        needs_ngo_selection=user.role == UserRole.worker and not user.ngo_organization_id,
    )


@router.delete("/me")
def delete_me(user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    delete_user_account(db, user)
    return {"deleted": True}


@router.get("/ngos", response_model=list[NgoPublicItem])
def list_ngos(db: Annotated[Session, Depends(get_db)]):
    rows = db.query(NgoOrganization).filter(NgoOrganization.active.is_(True)).order_by(NgoOrganization.name).all()
    return [
        NgoPublicItem(id=r.id, name=r.name, slug=r.slug, description=r.description) for r in rows
    ]


@router.post("/join-ngo")
def join_ngo(
    body: JoinNgoRequest,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    if user.role != UserRole.worker:
        raise HTTPException(400, "Only workers join an NGO")
    try:
        auth_service.assign_worker_ngo(db, user, body.ngo_id)
    except ValueError as e:
        raise HTTPException(400, str(e)) from e
    org = db.get(NgoOrganization, body.ngo_id)
    return {"ngo_id": body.ngo_id, "ngo_name": org.name if org else None}


@router.post("/ngo/register")
def ngo_register(body: NgoRegister, db: Annotated[Session, Depends(get_db)]):
    user = auth_service.register_ngo(db, body.email, body.password)
    return {"id": user.id, "email": user.email}


@router.post("/ngo/register-organization")
def ngo_register_organization(body: NgoOrgRegister, db: Annotated[Session, Depends(get_db)]):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    org, user = auth_service.register_ngo_organization(
        db,
        organization_name=body.organization_name,
        email=body.email,
        password=body.password,
        description=body.description,
    )
    token = auth_service.create_access_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "organization": {"id": org.id, "name": org.name, "slug": org.slug},
    }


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