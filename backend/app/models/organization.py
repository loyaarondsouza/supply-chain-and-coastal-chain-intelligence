"""
organization.py – Organization, ShippingCompanyProfile, OrganizationRolePermission

Relationships:
  Organization
  ├── users                     → List[User]
  ├── shipping_profile          → ShippingCompanyProfile (1-to-1, shipping orgs only)
  ├── role_permissions          → List[OrganizationRolePermission]
  ├── vessels                   → List[Vessel]          (back from vessel.py)
  ├── managed_ports             → List[Port]            (back from port.py – authority_org_id)
  ├── owned_cargo               → List[CargoItem]       (back from cargo.py)
  ├── transport_requests_as_owner   → List[TransportRequest]
  ├── transport_requests_as_target  → List[TransportRequest]
  ├── shipments_as_shipper      → List[Shipment]
  └── notifications             → List[Notification]   (back from analytics.py)
"""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.port import Port
    from app.models.vessel import Vessel
    from app.models.cargo import CargoItem, TransportRequest, Shipment
    from app.models.analytics import Notification


class Organization(Base):
    __tablename__ = "organizations"

    __table_args__ = (
        CheckConstraint(
            "org_type IN ('CARGO_OWNER', 'SHIPPING_COMPANY', 'PORT_AUTHORITY')",
            name="ck_organizations_org_type",
        ),
        CheckConstraint(
            "LENGTH(TRIM(name)) >= 2",
            name="ck_organizations_name_length",
        ),
        CheckConstraint(
            "gstin ~ '^[0-9A-Z]{15}$' OR gstin IS NULL",
            name="ck_organizations_gstin",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    org_type: Mapped[str] = mapped_column(String(30), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    reg_no: Mapped[Optional[str]] = mapped_column(String(64), unique=True, nullable=True)
    registered_on: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    gstin: Mapped[Optional[str]] = mapped_column(String(15), nullable=True)
    location: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    users: Mapped[List["User"]] = relationship(
        "User",
        back_populates="organization",
        cascade="all, delete-orphan",
        lazy="select",
    )
    shipping_profile: Mapped[Optional["ShippingCompanyProfile"]] = relationship(
        "ShippingCompanyProfile",
        back_populates="organization",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="select",
    )
    role_permissions: Mapped[List["OrganizationRolePermission"]] = relationship(
        "OrganizationRolePermission",
        back_populates="organization",
        cascade="all, delete-orphan",
        lazy="select",
    )
    vessels: Mapped[List["Vessel"]] = relationship(
        "Vessel",
        back_populates="shipping_org",
        foreign_keys="Vessel.shipping_org_id",
        lazy="select",
    )
    managed_ports: Mapped[List["Port"]] = relationship(
        "Port",
        back_populates="authority_org",
        foreign_keys="Port.authority_org_id",
        lazy="select",
    )
    owned_cargo: Mapped[List["CargoItem"]] = relationship(
        "CargoItem",
        back_populates="owner_org",
        foreign_keys="CargoItem.owner_org_id",
        lazy="select",
    )
    transport_requests_as_owner: Mapped[List["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="cargo_owner_org",
        foreign_keys="TransportRequest.cargo_owner_org_id",
        lazy="select",
    )
    transport_requests_as_target: Mapped[List["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="target_shipping_org",
        foreign_keys="TransportRequest.target_shipping_org_id",
        lazy="select",
    )
    shipments_as_shipper: Mapped[List["Shipment"]] = relationship(
        "Shipment",
        back_populates="shipping_org",
        foreign_keys="Shipment.shipping_org_id",
        lazy="select",
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification",
        back_populates="organization",
        foreign_keys="Notification.organization_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Organization id={self.id} type={self.org_type!r} name={self.name!r}>"


class ShippingCompanyProfile(Base):
    __tablename__ = "shipping_company_profiles"

    __table_args__ = (
        CheckConstraint("rate_per_ton_nm > 0", name="ck_shipping_profile_rate_pos"),
        CheckConstraint("default_speed_kn > 0", name="ck_shipping_profile_speed_pos"),
        CheckConstraint("departure_gap_days >= 0", name="ck_shipping_profile_gap_nonneg"),
        CheckConstraint("rating >= 0 AND rating <= 5", name="ck_shipping_profile_rating"),
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        primary_key=True,
    )
    rate_per_ton_nm: Mapped[Decimal] = mapped_column(
        Numeric(10, 4), nullable=False, server_default="1.50"
    )
    default_speed_kn: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="10.0"
    )
    departure_gap_days: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="2"
    )
    rating: Mapped[Decimal] = mapped_column(
        Numeric(3, 2), nullable=False, server_default="4.0"
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    organization: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="shipping_profile",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<ShippingCompanyProfile org={self.organization_id} "
            f"rate={self.rate_per_ton_nm} rating={self.rating}>"
        )


class OrganizationRolePermission(Base):
    __tablename__ = "organization_role_permissions"

    __table_args__ = (
        UniqueConstraint(
            "organization_id",
            "org_role",
            "module_key",
            name="uq_org_role_module",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    org_role: Mapped[str] = mapped_column(String(50), nullable=False)
    module_key: Mapped[str] = mapped_column(String(80), nullable=False)

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    organization: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="role_permissions",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<OrgRolePermission org={self.organization_id} "
            f"role={self.org_role!r} module={self.module_key!r}>"
        )
