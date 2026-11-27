"""
berth.py – Berth, BerthRequest, BerthAssignment

Relationships:
  Berth
  ├── port                  → Port
  ├── requests              → List[BerthRequest]      (assigned_berth_id)
  └── assignments           → List[BerthAssignment]

  BerthRequest
  ├── port                  → Port
  ├── vessel                → Vessel
  ├── voyage                → Voyage (optional)
  ├── assigned_berth        → Berth  (optional)
  ├── requested_by_user     → User   (optional)
  └── berth_assignment      → BerthAssignment (back – berth_request_id)

  BerthAssignment
  ├── port                  → Port
  ├── berth                 → Berth
  ├── vessel                → Vessel
  ├── voyage                → Voyage (optional)
  └── berth_request         → BerthRequest (optional)
"""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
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
    from app.models.port import Port
    from app.models.vessel import Vessel, Voyage
    from app.models.user import User


class Berth(Base):
    __tablename__ = "berths"

    __table_args__ = (
        UniqueConstraint("port_id", "berth_number", name="uq_berths_port_number"),
        CheckConstraint(
            "berth_type IN ('Container', 'Dry Bulk', 'Liquid Bulk', 'Multipurpose')",
            name="ck_berths_type",
        ),
        CheckConstraint("capacity_dwt > 0", name="ck_berths_capacity"),
        CheckConstraint("max_length_m > 0", name="ck_berths_max_length"),
        CheckConstraint("max_draft_m > 0", name="ck_berths_max_draft"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    berth_number: Mapped[str] = mapped_column(String(30), nullable=False)
    berth_type: Mapped[str] = mapped_column(String(30), nullable=False)
    capacity_dwt: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    max_length_m: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    max_draft_m: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    in_maintenance: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="false"
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="berths",
        lazy="select",
    )
    requests: Mapped[List["BerthRequest"]] = relationship(
        "BerthRequest",
        back_populates="assigned_berth",
        foreign_keys="BerthRequest.assigned_berth_id",
        lazy="select",
    )
    assignments: Mapped[List["BerthAssignment"]] = relationship(
        "BerthAssignment",
        back_populates="berth",
        cascade="all, delete-orphan",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Berth id={self.id} port={self.port_id} "
            f"number={self.berth_number!r} type={self.berth_type!r}>"
        )


class BerthRequest(Base):
    __tablename__ = "berth_requests"

    __table_args__ = (
        CheckConstraint(
            "purpose IN ('Arrival and docking', 'Loading', 'Unloading', 'Departure')",
            name="ck_berth_requests_purpose",
        ),
        CheckConstraint(
            "status IN ('Pending', 'Approved', 'Rejected', 'Departed')",
            name="ck_berth_requests_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    request_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id"),
        nullable=False,
        index=True,
    )
    vessel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id"),
        nullable=False,
        index=True,
    )
    voyage_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("voyages.id", ondelete="SET NULL"),
        nullable=True,
    )
    purpose: Mapped[str] = mapped_column(String(60), nullable=False)
    requested_eta: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="Pending"
    )
    assigned_berth_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("berths.id", ondelete="SET NULL"),
        nullable=True,
    )
    decision_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    requested_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="berth_requests",
        foreign_keys=[port_id],
        lazy="select",
    )
    vessel: Mapped["Vessel"] = relationship(
        "Vessel",
        back_populates="berth_requests",
        foreign_keys=[vessel_id],
        lazy="select",
    )
    voyage: Mapped[Optional["Voyage"]] = relationship(
        "Voyage",
        foreign_keys=[voyage_id],
        lazy="select",
    )
    assigned_berth: Mapped[Optional["Berth"]] = relationship(
        "Berth",
        back_populates="requests",
        foreign_keys=[assigned_berth_id],
        lazy="select",
    )
    requested_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        foreign_keys=[requested_by_user_id],
        lazy="select",
    )
    berth_assignment: Mapped[Optional["BerthAssignment"]] = relationship(
        "BerthAssignment",
        back_populates="berth_request",
        foreign_keys="BerthAssignment.berth_request_id",
        uselist=False,
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<BerthRequest id={self.id} code={self.request_code!r} "
            f"status={self.status!r}>"
        )


class BerthAssignment(Base):
    __tablename__ = "berth_assignments"

    __table_args__ = (
        CheckConstraint("end_time > start_time", name="ck_berth_assignments_window"),
        CheckConstraint(
            "status IN ('scheduled', 'active', 'completed', 'cancelled')",
            name="ck_berth_assignments_status",
        ),
        Index("ix_berth_assignments_berth_status", "berth_id", "status"),
        Index("ix_berth_assignments_vessel_status", "vessel_id", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id"),
        nullable=False,
        index=True,
    )
    berth_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("berths.id"),
        nullable=False,
    )
    vessel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id"),
        nullable=False,
    )
    voyage_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("voyages.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    berth_request_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("berth_requests.id", ondelete="SET NULL"),
        nullable=True,
    )
    start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    end_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="scheduled"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="berth_assignments",
        foreign_keys=[port_id],
        lazy="select",
    )
    berth: Mapped["Berth"] = relationship(
        "Berth",
        back_populates="assignments",
        foreign_keys=[berth_id],
        lazy="select",
    )
    vessel: Mapped["Vessel"] = relationship(
        "Vessel",
        foreign_keys=[vessel_id],
        lazy="select",
    )
    voyage: Mapped[Optional["Voyage"]] = relationship(
        "Voyage",
        back_populates="berth_assignments",
        foreign_keys=[voyage_id],
        lazy="select",
    )
    berth_request: Mapped[Optional["BerthRequest"]] = relationship(
        "BerthRequest",
        back_populates="berth_assignment",
        foreign_keys=[berth_request_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<BerthAssignment id={self.id} berth={self.berth_id} "
            f"vessel={self.vessel_id} status={self.status!r}>"
        )
