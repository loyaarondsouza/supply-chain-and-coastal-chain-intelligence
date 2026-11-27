"""
vessel.py – SQLAlchemy models for Vessel, Voyage, and VesselPositionLog.

Relationships declared here (back-populated on the other side where needed):

  Vessel
  ├── shipping_org        → Organization          (many vessels → 1 org)
  ├── current_port        → Port                  (optional docking port)
  ├── voyages             → List[Voyage]          (1 vessel → many voyages)
  ├── position_logs       → List[VesselPositionLog]
  ├── berth_requests      → List[BerthRequest]    (via berth.py)
  └── risk_alerts         → List[RiskAlert]       (via analytics.py)

  Voyage
  ├── vessel              → Vessel
  ├── origin_port         → Port
  ├── destination_port    → Port
  ├── route               → CoastalRoute (nullable)
  ├── position_logs       → List[VesselPositionLog]
  ├── berth_assignments   → List[BerthAssignment]  (via berth.py)
  └── shipments           → List[Shipment]          (via cargo.py)

  VesselPositionLog
  ├── voyage              → Voyage
  └── vessel              → Vessel
"""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CHAR,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

# ---------------------------------------------------------------------------
# TYPE_CHECKING-only imports to avoid circular imports at runtime.
# ---------------------------------------------------------------------------
if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.port import Port, CoastalRoute
    from app.models.berth import BerthRequest, BerthAssignment
    from app.models.cargo import Shipment
    from app.models.analytics import RiskAlert


# ---------------------------------------------------------------------------
# Vessel
# ---------------------------------------------------------------------------
class Vessel(Base):
    """A ship owned / operated by a shipping organisation."""

    __tablename__ = "vessels"

    __table_args__ = (
        CheckConstraint(
            "vessel_type IN ('Container', 'Bulk Carrier', 'Tanker', 'General Cargo', 'Ro-Ro')",
            name="ck_vessels_type",
        ),
        CheckConstraint("capacity_dwt > 0", name="ck_vessels_capacity"),
        CheckConstraint("length_m > 0", name="ck_vessels_length"),
        CheckConstraint("width_m > 0 OR width_m IS NULL", name="ck_vessels_width"),
        CheckConstraint("draft_m > 0", name="ck_vessels_draft"),
        CheckConstraint(
            "status IN ('Available', 'Assigned', 'In transit', 'Docked', 'Maintenance')",
            name="ck_vessels_status",
        ),
    )

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # ------------------------------------------------------------------
    # Foreign keys
    # ------------------------------------------------------------------
    shipping_org_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    current_port_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # ------------------------------------------------------------------
    # Vessel identity / specs
    # ------------------------------------------------------------------
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    imo: Mapped[str] = mapped_column(CHAR(7), unique=True, nullable=False)
    vessel_type: Mapped[str] = mapped_column(String(40), nullable=False)

    # Capacity / dimensions
    capacity_dwt: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    length_m: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    width_m: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    draft_m: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)

    # ------------------------------------------------------------------
    # Operational state
    # ------------------------------------------------------------------
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="Available"
    )
    # Human-readable label shown on the shipping-company dashboard
    # (e.g. "En route to Chennai", "Docked at VCHP", "Idle")
    location_label: Mapped[str] = mapped_column(
        String(150), nullable=False, server_default="Unassigned"
    )
    # Soft-delete / decommission flag
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="true"
    )

    # Optional free-text notes (maintenance remarks, special cargo capability, etc.)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # ------------------------------------------------------------------
    # ORM Relationships
    # ------------------------------------------------------------------
    shipping_org: Mapped["Organization"] = relationship(
        "Organization",
        foreign_keys=[shipping_org_id],
        back_populates="vessels",
        lazy="select",
    )
    current_port: Mapped[Optional["Port"]] = relationship(
        "Port",
        foreign_keys=[current_port_id],
        back_populates="docked_vessels",
        lazy="select",
    )
    voyages: Mapped[List["Voyage"]] = relationship(
        "Voyage",
        back_populates="vessel",
        cascade="all, delete-orphan",
        order_by="Voyage.scheduled_eta",
        lazy="select",
    )
    position_logs: Mapped[List["VesselPositionLog"]] = relationship(
        "VesselPositionLog",
        back_populates="vessel",
        cascade="all, delete-orphan",
        order_by="VesselPositionLog.recorded_at",
        lazy="select",
    )
    berth_requests: Mapped[List["BerthRequest"]] = relationship(
        "BerthRequest",
        back_populates="vessel",
        cascade="all, delete-orphan",
        lazy="select",
    )
    risk_alerts: Mapped[List["RiskAlert"]] = relationship(
        "RiskAlert",
        back_populates="vessel",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Vessel id={self.id} imo={self.imo} name={self.name!r} status={self.status!r}>"


# ---------------------------------------------------------------------------
# Voyage
# ---------------------------------------------------------------------------
class Voyage(Base):
    """
    A single planned/active/completed trip of a Vessel from one port to another.

    Statuses mirror the port-authority traffic board:
      Planned → Awaiting berth → Docked → Loading → Ready for departure
      → In transit → Arrived → Unloading → Completed
      (or Delayed / Cancelled at any point)

    port_traffic_stage is used by the port authority live traffic view:
      incoming | waiting | docked | departing | departed
    """

    __tablename__ = "voyages"

    __table_args__ = (
        CheckConstraint(
            "origin_port_id <> destination_port_id",
            name="ck_voyages_distinct_ports",
        ),
        CheckConstraint(
            "status IN ("
            "'Planned', 'Awaiting berth', 'Docked', 'Loading', "
            "'Ready for departure', 'In transit', 'Arrived', 'Unloading', "
            "'Completed', 'Delayed', 'Cancelled'"
            ")",
            name="ck_voyages_status",
        ),
        CheckConstraint(
            "port_traffic_stage IN ('incoming', 'waiting', 'docked', 'departing', 'departed')",
            name="ck_voyages_traffic_stage",
        ),
        CheckConstraint(
            "progress_pct >= 0 AND progress_pct <= 100",
            name="ck_voyages_progress",
        ),
        CheckConstraint(
            "scheduled_eta >= scheduled_departure OR scheduled_departure IS NULL",
            name="ck_voyages_eta_after_departure",
        ),
    )

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # ------------------------------------------------------------------
    # Business key
    # ------------------------------------------------------------------
    voyage_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)

    # ------------------------------------------------------------------
    # Foreign keys
    # ------------------------------------------------------------------
    vessel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    origin_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    destination_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    route_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("coastal_routes.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # ------------------------------------------------------------------
    # Status / progress
    # ------------------------------------------------------------------
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="Planned"
    )
    # Coarser stage used by port-authority traffic board
    port_traffic_stage: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="incoming"
    )
    progress_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="0"
    )

    # ------------------------------------------------------------------
    # Navigation data (last known position & speed)
    # ------------------------------------------------------------------
    speed_kn: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="12.0"
    )
    current_lat: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    current_lng: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # ------------------------------------------------------------------
    # Schedule & actuals
    # ------------------------------------------------------------------
    scheduled_departure: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    actual_departure: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    scheduled_eta: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    # Recalculated ETA updated in-flight (may differ from scheduled_eta)
    current_eta: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    arrived_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    actual_arrival: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # ------------------------------------------------------------------
    # ORM Relationships
    # ------------------------------------------------------------------
    vessel: Mapped["Vessel"] = relationship(
        "Vessel",
        back_populates="voyages",
        lazy="select",
    )
    origin_port: Mapped["Port"] = relationship(
        "Port",
        foreign_keys=[origin_port_id],
        back_populates="outbound_voyages",
        lazy="select",
    )
    destination_port: Mapped["Port"] = relationship(
        "Port",
        foreign_keys=[destination_port_id],
        back_populates="inbound_voyages",
        lazy="select",
    )
    route: Mapped[Optional["CoastalRoute"]] = relationship(
        "CoastalRoute",
        back_populates="voyages",
        lazy="select",
    )
    position_logs: Mapped[List["VesselPositionLog"]] = relationship(
        "VesselPositionLog",
        back_populates="voyage",
        cascade="all, delete-orphan",
        order_by="VesselPositionLog.recorded_at",
        lazy="select",
    )
    berth_assignments: Mapped[List["BerthAssignment"]] = relationship(
        "BerthAssignment",
        back_populates="voyage",
        cascade="all, delete-orphan",
        lazy="select",
    )
    shipments: Mapped[List["Shipment"]] = relationship(
        "Shipment",
        back_populates="voyage",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Voyage id={self.id} code={self.voyage_code!r} "
            f"vessel_id={self.vessel_id} status={self.status!r}>"
        )


# ---------------------------------------------------------------------------
# VesselPositionLog
# ---------------------------------------------------------------------------
class VesselPositionLog(Base):
    """
    Immutable AIS-style breadcrumb written every N minutes during a voyage.
    Used to reconstruct a vessel's track and calculate actual sailing time.
    """

    __tablename__ = "vessel_position_logs"

    __table_args__ = (
        CheckConstraint(
            "(heading_deg >= 0 AND heading_deg <= 359) OR heading_deg IS NULL",
            name="ck_vessel_pos_heading",
        ),
        CheckConstraint(
            "speed_kn >= 0",
            name="ck_vessel_pos_speed",
        ),
        CheckConstraint(
            "lat >= -90 AND lat <= 90",
            name="ck_vessel_pos_lat",
        ),
        CheckConstraint(
            "lng >= -180 AND lng <= 180",
            name="ck_vessel_pos_lng",
        ),
    )

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # ------------------------------------------------------------------
    # Foreign keys
    # ------------------------------------------------------------------
    voyage_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("voyages.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    vessel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # ------------------------------------------------------------------
    # Position data
    # ------------------------------------------------------------------
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    speed_kn: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="0"
    )
    heading_deg: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Optional event note (e.g. "Entered territorial waters", "Engine slow-down")
    event_note: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    # ------------------------------------------------------------------
    # Timestamp (indexed for efficient time-range queries)
    # ------------------------------------------------------------------
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        index=True,
    )

    # ------------------------------------------------------------------
    # ORM Relationships
    # ------------------------------------------------------------------
    voyage: Mapped["Voyage"] = relationship(
        "Voyage",
        back_populates="position_logs",
        lazy="select",
    )
    vessel: Mapped["Vessel"] = relationship(
        "Vessel",
        back_populates="position_logs",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<VesselPositionLog id={self.id} vessel_id={self.vessel_id} "
            f"lat={self.lat} lng={self.lng} at={self.recorded_at}>"
        )
