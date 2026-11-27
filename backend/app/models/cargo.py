"""
cargo.py – CargoItem, TransportRequest, TransportRequestHistory, Shipment, ShipmentEvent

Relationships:
  CargoItem
  ├── owner_org             → Organization
  ├── origin_port           → Port
  ├── destination_port      → Port
  ├── transport_requests    → List[TransportRequest]
  ├── shipments             → List[Shipment]
  └── inventory_lots        → List[InventoryLot]      (back from inventory.py)

  TransportRequest
  ├── cargo                 → CargoItem
  ├── cargo_owner_org       → Organization
  ├── target_shipping_org   → Organization (optional)
  ├── assigned_vessel       → Vessel (optional)
  ├── origin_port           → Port
  ├── destination_port      → Port
  ├── history               → List[TransportRequestHistory]
  └── shipment              → Shipment (1-to-1, optional)

  TransportRequestHistory
  ├── request               → TransportRequest
  └── changed_by_user       → User (optional)

  Shipment
  ├── request               → TransportRequest (optional)
  ├── cargo                 → CargoItem
  ├── shipping_org          → Organization
  ├── vessel                → Vessel
  ├── voyage                → Voyage (optional)
  ├── origin_port           → Port
  ├── destination_port      → Port
  └── events                → List[ShipmentEvent]

  ShipmentEvent
  ├── shipment              → Shipment
  └── created_by_user       → User (optional)
"""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.port import Port
    from app.models.vessel import Vessel, Voyage
    from app.models.user import User
    from app.models.inventory import InventoryLot


class CargoItem(Base):
    __tablename__ = "cargo_items"

    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_cargo_items_quantity"),
        CheckConstraint("weight_tons > 0", name="ck_cargo_items_weight"),
        CheckConstraint("length_m >= 0", name="ck_cargo_items_length"),
        CheckConstraint("width_m >= 0", name="ck_cargo_items_width"),
        CheckConstraint("height_m >= 0", name="ck_cargo_items_height"),
        CheckConstraint(
            "origin_port_id <> destination_port_id",
            name="ck_cargo_items_distinct_ports",
        ),
        CheckConstraint(
            "category IN ("
            "'Agricultural products', 'Food products', 'Construction materials', "
            "'Industrial goods', 'Fertilizers', 'Containers', 'Other general cargo', "
            "'Dry Bulk', 'Liquid Bulk', 'Break Bulk', 'Vehicles'"
            ")",
            name="ck_cargo_items_category",
        ),
        CheckConstraint(
            "unit IN ('tons', 'kg', 'containers (TEU)', 'bags', 'pallets', 'm³')",
            name="ck_cargo_items_unit",
        ),
        CheckConstraint(
            "storage_requirement IN ("
            "'Ambient open yard', 'Covered warehouse', 'Cool and dry', "
            "'Refrigerated', 'Hazardous segregated'"
            ")",
            name="ck_cargo_items_storage",
        ),
        CheckConstraint(
            "status IN ("
            "'Registered', 'Awaiting transport', 'In transit', 'Stored at port', "
            "'Delivered', 'Expected', 'Arrived', 'Unloading', 'Stored', "
            "'Loading', 'Completed', 'On Hold'"
            ")",
            name="ck_cargo_items_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    cargo_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    owner_org_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    unit: Mapped[str] = mapped_column(String(30), nullable=False, server_default="tons")
    weight_tons: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    length_m: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    width_m: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    height_m: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    storage_requirement: Mapped[str] = mapped_column(String(60), nullable=False)
    handling_flags: Mapped[List[str]] = mapped_column(
        ARRAY(String(40)), nullable=False, server_default="{}"
    )
    origin_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    destination_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="Registered"
    )
    previous_status: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    owner_org: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="owned_cargo",
        foreign_keys=[owner_org_id],
        lazy="select",
    )
    origin_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="cargo_as_origin",
        foreign_keys=[origin_port_id],
        lazy="select",
    )
    destination_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="cargo_as_destination",
        foreign_keys=[destination_port_id],
        lazy="select",
    )
    transport_requests: Mapped[List["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="cargo",
        foreign_keys="TransportRequest.cargo_id",
        lazy="select",
    )
    shipments: Mapped[List["Shipment"]] = relationship(
        "Shipment",
        back_populates="cargo",
        foreign_keys="Shipment.cargo_id",
        lazy="select",
    )
    inventory_lots: Mapped[List["InventoryLot"]] = relationship(
        "InventoryLot",
        back_populates="cargo",
        foreign_keys="InventoryLot.cargo_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<CargoItem id={self.id} code={self.cargo_code!r} "
            f"name={self.name!r} status={self.status!r}>"
        )


class TransportRequest(Base):
    __tablename__ = "transport_requests"

    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_transport_requests_quantity"),
        CheckConstraint(
            "origin_port_id <> destination_port_id",
            name="ck_transport_requests_distinct_ports",
        ),
        CheckConstraint(
            "status IN ("
            "'Draft', 'Submitted', 'Under review', 'Accepted', "
            "'Rejected', 'Cancelled', 'Completed'"
            ")",
            name="ck_transport_requests_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    request_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    cargo_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cargo_items.id"),
        nullable=False,
        index=True,
    )
    cargo_owner_org_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id"),
        nullable=False,
        index=True,
    )
    target_shipping_org_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    assigned_vessel_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id", ondelete="SET NULL"),
        nullable=True,
    )
    origin_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    destination_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    unit: Mapped[str] = mapped_column(String(30), nullable=False)
    est_tons: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    requested_date: Mapped[date] = mapped_column(Date, nullable=False)
    requirements: Mapped[str] = mapped_column(Text, nullable=False, server_default="")
    est_cost: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 2), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default="Draft"
    )
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status_updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    cargo: Mapped["CargoItem"] = relationship(
        "CargoItem",
        back_populates="transport_requests",
        foreign_keys=[cargo_id],
        lazy="select",
    )
    cargo_owner_org: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="transport_requests_as_owner",
        foreign_keys=[cargo_owner_org_id],
        lazy="select",
    )
    target_shipping_org: Mapped[Optional["Organization"]] = relationship(
        "Organization",
        back_populates="transport_requests_as_target",
        foreign_keys=[target_shipping_org_id],
        lazy="select",
    )
    assigned_vessel: Mapped[Optional["Vessel"]] = relationship(
        "Vessel",
        foreign_keys=[assigned_vessel_id],
        lazy="select",
    )
    origin_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="transport_requests_origin",
        foreign_keys=[origin_port_id],
        lazy="select",
    )
    destination_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="transport_requests_dest",
        foreign_keys=[destination_port_id],
        lazy="select",
    )
    history: Mapped[List["TransportRequestHistory"]] = relationship(
        "TransportRequestHistory",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="TransportRequestHistory.changed_at",
        lazy="select",
    )
    shipment: Mapped[Optional["Shipment"]] = relationship(
        "Shipment",
        back_populates="request",
        foreign_keys="Shipment.request_id",
        uselist=False,
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<TransportRequest id={self.id} code={self.request_code!r} "
            f"status={self.status!r}>"
        )


class TransportRequestHistory(Base):
    __tablename__ = "transport_request_history"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    request_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("transport_requests.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    changed_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    request: Mapped["TransportRequest"] = relationship(
        "TransportRequest",
        back_populates="history",
        lazy="select",
    )
    changed_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="transport_request_history",
        foreign_keys=[changed_by_user_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<TransportRequestHistory id={self.id} request={self.request_id} "
            f"status={self.status!r} at={self.changed_at}>"
        )


class Shipment(Base):
    __tablename__ = "shipments"

    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_shipments_quantity"),
        CheckConstraint(
            "progress_pct >= 0 AND progress_pct <= 100", name="ck_shipments_progress"
        ),
        CheckConstraint("unloaded_tons >= 0", name="ck_shipments_unloaded"),
        CheckConstraint("loaded_tons >= 0", name="ck_shipments_loaded"),
        CheckConstraint(
            "status IN ("
            "'Scheduled', 'Awaiting loading', 'Loading', 'Loaded', "
            "'In transit', 'Unloading', 'Delivered'"
            ")",
            name="ck_shipments_status",
        ),
        Index("ix_shipments_shipment_id_occurred", "id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    shipment_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    request_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("transport_requests.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )
    cargo_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cargo_items.id"),
        nullable=False,
        index=True,
    )
    shipping_org_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id"),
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
        index=True,
    )
    origin_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    destination_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    unit: Mapped[str] = mapped_column(String(30), nullable=False)
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="Scheduled"
    )
    progress_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="0"
    )
    distance_nm: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2), nullable=True)
    departure_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    eta_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    delay_hours: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    is_delayed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="false"
    )
    cost: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 2), nullable=True)
    unloaded_tons: Mapped[Decimal] = mapped_column(
        Numeric(12, 3), nullable=False, server_default="0"
    )
    loaded_tons: Mapped[Decimal] = mapped_column(
        Numeric(12, 3), nullable=False, server_default="0"
    )
    expected_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    arrived_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    request: Mapped[Optional["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="shipment",
        foreign_keys=[request_id],
        lazy="select",
    )
    cargo: Mapped["CargoItem"] = relationship(
        "CargoItem",
        back_populates="shipments",
        foreign_keys=[cargo_id],
        lazy="select",
    )
    shipping_org: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="shipments_as_shipper",
        foreign_keys=[shipping_org_id],
        lazy="select",
    )
    vessel: Mapped["Vessel"] = relationship(
        "Vessel",
        foreign_keys=[vessel_id],
        lazy="select",
    )
    voyage: Mapped[Optional["Voyage"]] = relationship(
        "Voyage",
        back_populates="shipments",
        foreign_keys=[voyage_id],
        lazy="select",
    )
    origin_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="shipments_origin",
        foreign_keys=[origin_port_id],
        lazy="select",
    )
    destination_port: Mapped["Port"] = relationship(
        "Port",
        back_populates="shipments_dest",
        foreign_keys=[destination_port_id],
        lazy="select",
    )
    events: Mapped[List["ShipmentEvent"]] = relationship(
        "ShipmentEvent",
        back_populates="shipment",
        cascade="all, delete-orphan",
        order_by="ShipmentEvent.occurred_at",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Shipment id={self.id} code={self.shipment_code!r} "
            f"status={self.status!r}>"
        )


class ShipmentEvent(Base):
    __tablename__ = "shipment_events"

    __table_args__ = (
        Index("ix_shipment_events_shipment_occurred", "shipment_id", "occurred_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    shipment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("shipments.id", ondelete="CASCADE"),
        nullable=False,
    )
    event_type: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="status"
    )
    event_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    shipment: Mapped["Shipment"] = relationship(
        "Shipment",
        back_populates="events",
        lazy="select",
    )
    created_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="shipment_events",
        foreign_keys=[created_by_user_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<ShipmentEvent id={self.id} shipment={self.shipment_id} "
            f"type={self.event_type!r} at={self.occurred_at}>"
        )
