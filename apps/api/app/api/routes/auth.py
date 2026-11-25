from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, log_audit, require_roles
from app.core.security import create_access_token, get_password_hash, verify_password
from app.database.session import get_db
from app.models import Role, User, UserRole
from app.schemas.schemas import TokenOut, UserCreate, UserLogin, UserOut, UserRoleUpdate

router = APIRouter(tags=["Authentication & Users"])

VALID_ROLES = {r.value for r in UserRole}


@router.post("/auth/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email is already registered.")
    # Public registration defaults to FIELD_TECHNICIAN unless admin creates privileged accounts
    role_val = payload.role if payload.role in VALID_ROLES else UserRole.FIELD_TECHNICIAN.value
    if role_val == UserRole.ADMINISTRATOR.value:
        role_val = UserRole.FIELD_TECHNICIAN.value

    role_obj = db.query(Role).filter(Role.name == role_val).first()
    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name,
        hashed_password=get_password_hash(payload.password),
        role=role_val,
        role_id=role_obj.id if role_obj else None,
        phone=payload.phone,
    )
    db.add(user)
    db.flush()
    log_audit(db, user, "USER_REGISTERED", "user", user.id, {"role": user.role})
    db.commit()
    db.refresh(user)
    return user


@router.post("/auth/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    token = create_access_token(subject=user.id, role=user.role)
    log_audit(db, user, "USER_LOGIN", "user", user.id)
    db.commit()
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/users", response_model=list[UserOut])
def list_users(
    role: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            UserRole.ADMINISTRATOR,
            UserRole.MAINTENANCE_LEAD,
            UserRole.SYSTEM_OPERATOR,
        )
    ),
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    return q.order_by(User.full_name.asc()).all()


@router.put("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR)),
):
    if payload.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {sorted(VALID_ROLES)}")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    log_audit(db, current_user, "USER_ROLE_UPDATED", "user", user.id, {"role": user.role, "is_active": user.is_active})
    db.commit()
    db.refresh(user)
    return user
