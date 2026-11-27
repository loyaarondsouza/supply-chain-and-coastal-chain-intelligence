"""
user.py – User model

Relationships:
  User
  ├── organization              → Organization
  ├── transport_request_history → List[TransportRequestHistory]  (changed_by_user_id)
  ├── shipment_events           → List[ShipmentEvent]            (created_by_user_id)
  ├── inventory_transactions    → List[InventoryTransaction]      (recorded_by_user_id)
  ├── acknowledged_risk_alerts  → List[RiskAlert]                (acknowledged_by_user_id)
  └── notifications             → List[Notification]             (recipient_user_id)
"""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, List

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.cargo import TransportRequestHistory, ShipmentEvent
    from app.models.inventory import InventoryTransaction
    from app.models.analytics import RiskAlert, Notification


class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        CheckConstraint(
            "platform_role IN ('CARGO_OWNER', 'SHIPPING_COMPANY', 'PORT_AUTHORITY')",
            name="ck_users_platform_role",
        ),
        CheckConstraint(
            "theme_pref IN ('light', 'dark')",
            name="ck_users_theme_pref",
        ),
        CheckConstraint(
            "storage_threshold_pct BETWEEN 50 AND 99",
            name="ck_users_storage_threshold",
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
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    platform_role: Mapped[str] = mapped_column(String(30), nullable=False)
    org_role: Mapped[str] = mapped_column(
        String(50), nullable=False, server_default="Viewer"
    )
    theme_pref: Mapped[str] = mapped_column(
        String(10), nullable=False, server_default="light"
    )
    storage_threshold_pct: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="85"
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="true"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    organization: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="users",
        lazy="select",
    )
    transport_request_history: Mapped[List["TransportRequestHistory"]] = relationship(
        "TransportRequestHistory",
        back_populates="changed_by_user",
        foreign_keys="TransportRequestHistory.changed_by_user_id",
        lazy="select",
    )
    shipment_events: Mapped[List["ShipmentEvent"]] = relationship(
        "ShipmentEvent",
        back_populates="created_by_user",
        foreign_keys="ShipmentEvent.created_by_user_id",
        lazy="select",
    )
    inventory_transactions: Mapped[List["InventoryTransaction"]] = relationship(
        "InventoryTransaction",
        back_populates="recorded_by_user",
        foreign_keys="InventoryTransaction.recorded_by_user_id",
        lazy="select",
    )
    acknowledged_risk_alerts: Mapped[List["RiskAlert"]] = relationship(
        "RiskAlert",
        back_populates="acknowledged_by_user",
        foreign_keys="RiskAlert.acknowledged_by_user_id",
        lazy="select",
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification",
        back_populates="recipient_user",
        foreign_keys="Notification.recipient_user_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email!r} role={self.platform_role!r}>"
