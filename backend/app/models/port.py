"""
port.py – Port, CoastalRoute, RouteWaypoint

Relationships:
  Port
  ├── authority_org         → Organization          (optional)
  ├── berths                → List[Berth]
  ├── berth_requests        → List[BerthRequest]
  ├── berth_assignments     → List[BerthAssignment]
  ├── warehouses            → List[Warehouse]
  ├── inventory_lots        → List[InventoryLot]
  ├── inventory_transactions→ List[InventoryTransaction]
  ├── daily_metrics         → List[PortDailyMetric]
  ├── weather_observations  → List[WeatherObservation]
  ├── risk_alerts           → List[RiskAlert]
  ├── activity_logs         → List[ActivityLog]
  ├── docked_vessels        → List[Vessel]           (current_port_id)
  ├── outbound_voyages      → List[Voyage]           (origin_port_id)
  ├── inbound_voyages       → List[Voyage]           (destination_port_id)
  ├── cargo_as_origin       → List[CargoItem]        (origin_port_id)
  ├── cargo_as_destination  → List[CargoItem]        (destination_port_id)
  ├── transport_requests_origin → List[TransportRequest]
  ├── transport_requests_dest   → List[TransportRequest]
  ├── shipments_origin      → List[Shipment]
  └── shipments_dest        → List[Shipment]

  CoastalRoute
  ├── origin_port           → Port
  ├── destination_port      → Port
  ├── waypoints             → List[RouteWaypoint]
  └── voyages               → List[Voyage]

  RouteWaypoint
  └── route                 → CoastalRoute
"""

import uuid
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CHAR,
    CheckConstraint,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.vessel import Vessel, Voyage
    from app.models.berth import Berth, BerthRequest, BerthAssignment
    from app.models.cargo import CargoItem, TransportRequest, Shipment
    from app.models.inventory import Warehouse, InventoryLot, InventoryTransaction
    from app.models.analytics import (
        PortDailyMetric,
        WeatherObservation,
        RiskAlert,
        ActivityLog,
    )


class Port(Base):
    __tablename__ = "ports"

    __table_args__ = (
        CheckConstraint("coast IN ('W', 'E') OR coast IS NULL", name="ck_ports_coast"),
        CheckConstraint(
            "handling_capacity_tpd > 0 OR handling_capacity_tpd IS NULL",
            name="ck_ports_handling_capacity",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    code: Mapped[str] = mapped_column(String(10), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    coast: Mapped[Optional[str]] = mapped_column(CHAR(1), nullable=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    is_managed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="false"
    )
    handling_capacity_tpd: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    water_depth_m: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    authority_org_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    authority_org: Mapped[Optional["Organization"]] = relationship(
        "Organization",
        back_populates="managed_ports",
        foreign_keys=[authority_org_id],
        lazy="select",
    )
    berths: Mapped[List["Berth"]] = relationship(
        "Berth",
        back_populates="port",
        cascade="all, delete-orphan",
        lazy="select",
    )
    berth_requests: Mapped[List["BerthRequest"]] = relationship(
        "BerthRequest",
        back_populates="port",
        foreign_keys="BerthRequest.port_id",
        lazy="select",
    )
    berth_assignments: Mapped[List["BerthAssignment"]] = relationship(
        "BerthAssignment",
        back_populates="port",
        foreign_keys="BerthAssignment.port_id",
        lazy="select",
    )
    warehouses: Mapped[List["Warehouse"]] = relationship(
        "Warehouse",
        back_populates="port",
        cascade="all, delete-orphan",
        lazy="select",
    )
    inventory_lots: Mapped[List["InventoryLot"]] = relationship(
        "InventoryLot",
        back_populates="port",
        foreign_keys="InventoryLot.port_id",
        lazy="select",
    )
    inventory_transactions: Mapped[List["InventoryTransaction"]] = relationship(
        "InventoryTransaction",
        back_populates="port",
        foreign_keys="InventoryTransaction.port_id",
        lazy="select",
    )
    daily_metrics: Mapped[List["PortDailyMetric"]] = relationship(
        "PortDailyMetric",
        back_populates="port",
        cascade="all, delete-orphan",
        order_by="PortDailyMetric.metric_date",
        lazy="select",
    )
    weather_observations: Mapped[List["WeatherObservation"]] = relationship(
        "WeatherObservation",
        back_populates="port",
        foreign_keys="WeatherObservation.port_id",
        lazy="select",
    )
    risk_alerts: Mapped[List["RiskAlert"]] = relationship(
        "RiskAlert",
        back_populates="port",
        foreign_keys="RiskAlert.port_id",
        lazy="select",
    )
    activity_logs: Mapped[List["ActivityLog"]] = relationship(
        "ActivityLog",
        back_populates="port",
        foreign_keys="ActivityLog.port_id",
        lazy="select",
    )
    docked_vessels: Mapped[List["Vessel"]] = relationship(
        "Vessel",
        back_populates="current_port",
        foreign_keys="Vessel.current_port_id",
        lazy="select",
    )
    outbound_voyages: Mapped[List["Voyage"]] = relationship(
        "Voyage",
        back_populates="origin_port",
        foreign_keys="Voyage.origin_port_id",
        lazy="select",
    )
    inbound_voyages: Mapped[List["Voyage"]] = relationship(
        "Voyage",
        back_populates="destination_port",
        foreign_keys="Voyage.destination_port_id",
        lazy="select",
    )
    cargo_as_origin: Mapped[List["CargoItem"]] = relationship(
        "CargoItem",
        back_populates="origin_port",
        foreign_keys="CargoItem.origin_port_id",
        lazy="select",
    )
    cargo_as_destination: Mapped[List["CargoItem"]] = relationship(
        "CargoItem",
        back_populates="destination_port",
        foreign_keys="CargoItem.destination_port_id",
        lazy="select",
    )
    transport_requests_origin: Mapped[List["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="origin_port",
        foreign_keys="TransportRequest.origin_port_id",
        lazy="select",
    )
    transport_requests_dest: Mapped[List["TransportRequest"]] = relationship(
        "TransportRequest",
        back_populates="destination_port",
        foreign_keys="TransportRequest.destination_port_id",
        lazy="select",
    )
    shipments_origin: Mapped[List["Shipment"]] = relationship(
        "Shipment",
        back_populates="origin_port",
        foreign_keys="Shipment.origin_port_id",
        lazy="select",
    )
    shipments_dest: Mapped[List["Shipment"]] = relationship(
        "Shipment",
        back_populates="destination_port",
        foreign_keys="Shipment.destination_port_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<Port id={self.id} code={self.code!r} name={self.name!r}>"


class CoastalRoute(Base):
    __tablename__ = "coastal_routes"

    __table_args__ = (
        CheckConstraint(
            "origin_port_id <> destination_port_id",
            name="ck_coastal_routes_distinct_ports",
        ),
        CheckConstraint(
            "variant IN ('inshore', 'offshore', 'sheltered')",
            name="ck_coastal_routes_variant",
        ),
        CheckConstraint("distance_nm > 0", name="ck_coastal_routes_distance"),
        CheckConstraint(
            "risk_score >= 0 AND risk_score <= 10", name="ck_coastal_routes_risk"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    route_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    origin_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False, index=True
    )
    destination_port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ports.id"), nullable=False, index=True
    )
    variant: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default="inshore"
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    distance_nm: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    risk_score: Mapped[Decimal] = mapped_column(
        Numeric(4, 2), nullable=False, server_default="0"
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    origin_port: Mapped["Port"] = relationship(
        "Port",
        foreign_keys=[origin_port_id],
        lazy="select",
    )
    destination_port: Mapped["Port"] = relationship(
        "Port",
        foreign_keys=[destination_port_id],
        lazy="select",
    )
    waypoints: Mapped[List["RouteWaypoint"]] = relationship(
        "RouteWaypoint",
        back_populates="route",
        cascade="all, delete-orphan",
        order_by="RouteWaypoint.seq_order",
        lazy="select",
    )
    voyages: Mapped[List["Voyage"]] = relationship(
        "Voyage",
        back_populates="route",
        foreign_keys="Voyage.route_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return f"<CoastalRoute id={self.id} code={self.route_code!r} name={self.name!r}>"


class RouteWaypoint(Base):
    __tablename__ = "route_waypoints"

    __table_args__ = (
        UniqueConstraint("route_id", "seq_order", name="uq_route_waypoints_seq"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    route_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("coastal_routes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    seq_order: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    is_port: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="false"
    )
    base_risk: Mapped[Decimal] = mapped_column(
        Numeric(4, 2), nullable=False, server_default="3.0"
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    route: Mapped["CoastalRoute"] = relationship(
        "CoastalRoute",
        back_populates="waypoints",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<RouteWaypoint id={self.id} route={self.route_id} "
            f"seq={self.seq_order} name={self.name!r}>"
        )
