"""
analytics.py – PortDailyMetric, WeatherObservation, RiskAlert, Notification, ActivityLog

Relationships:
  PortDailyMetric
  └── port                  → Port

  WeatherObservation
  └── port                  → Port (optional)

  RiskAlert
  ├── port                  → Port (optional)
  ├── voyage                → Voyage (optional)
  └── acknowledged_by_user  → User (optional)

  Notification
  ├── recipient_user        → User (optional)
  └── organization          → Organization (optional)

  ActivityLog
  ├── port                  → Port (optional)
  ├── organization          → Organization (optional)
  └── actor_user            → User (optional)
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
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.port import Port
    from app.models.vessel import Voyage
    from app.models.user import User
    from app.models.organization import Organization


class PortDailyMetric(Base):
    __tablename__ = "port_daily_metrics"

    __table_args__ = (
        UniqueConstraint("port_id", "metric_date", name="uq_port_daily_metrics_date"),
        CheckConstraint(
            "congestion_index >= 0 AND congestion_index <= 100",
            name="ck_port_daily_metrics_congestion",
        ),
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
    metric_date: Mapped[date] = mapped_column(Date, nullable=False)
    category_volumes: Mapped[dict] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    arrivals_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="0"
    )
    departures_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="0"
    )
    berth_utilization_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="0"
    )
    avg_waiting_hours: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    turnaround_hours: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(6, 2), nullable=True
    )
    congestion_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default="0"
    )
    warehouse_utilization_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, server_default="0"
    )
    productivity_tph: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(8, 2), nullable=True
    )
    delay_hours: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="daily_metrics",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<PortDailyMetric id={self.id} port={self.port_id} "
            f"date={self.metric_date}>"
        )


class WeatherObservation(Base):
    __tablename__ = "weather_observations"

    __table_args__ = (
        Index("ix_weather_observations_port_date", "port_id", "forecast_date"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    port_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="CASCADE"),
        nullable=True,
    )
    waypoint_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    condition: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    wind_kn: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    gust_kn: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    wind_dir: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    rain_mm: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, server_default="0"
    )
    wave_m: Mapped[Decimal] = mapped_column(
        Numeric(4, 2), nullable=False, server_default="0"
    )
    visibility_km: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    temp_c: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 1), nullable=True)
    warnings: Mapped[List[str]] = mapped_column(
        ARRAY(String(120)), nullable=False, server_default="{}"
    )
    # NULL = current observation; non-null = 5-day forecast entry
    forecast_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped[Optional["Port"]] = relationship(
        "Port",
        back_populates="weather_observations",
        foreign_keys=[port_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<WeatherObservation id={self.id} port={self.port_id} "
            f"wind={self.wind_kn}kn at={self.observed_at}>"
        )


class RiskAlert(Base):
    __tablename__ = "risk_alerts"

    __table_args__ = (
        CheckConstraint(
            "severity IN ('Critical', 'High', 'Medium', 'Low')",
            name="ck_risk_alerts_severity",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    # Unique de-dupe key, e.g. "chennai:weather" or "VY-1042|Ratnagiri offshore"
    risk_key: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    port_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    voyage_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("voyages.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    # vessel_id FK kept on Vessel side via back_populates
    vessel_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vessels.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    detail: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    acknowledged_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped[Optional["Port"]] = relationship(
        "Port",
        back_populates="risk_alerts",
        foreign_keys=[port_id],
        lazy="select",
    )
    voyage: Mapped[Optional["Voyage"]] = relationship(
        "Voyage",
        foreign_keys=[voyage_id],
        lazy="select",
    )
    vessel: Mapped[Optional["Vessel"]] = relationship(  # type: ignore[name-defined]
        "Vessel",
        back_populates="risk_alerts",
        foreign_keys=[vessel_id],
        lazy="select",
    )
    acknowledged_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="acknowledged_risk_alerts",
        foreign_keys=[acknowledged_by_user_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<RiskAlert id={self.id} key={self.risk_key!r} "
            f"severity={self.severity!r}>"
        )


class Notification(Base):
    __tablename__ = "notifications"

    __table_args__ = (
        Index(
            "ix_notifications_user_read",
            "recipient_user_id",
            "is_read",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    recipient_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
    )
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    notification_type: Mapped[str] = mapped_column(String(30), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False, server_default="")
    link: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    is_read: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="false"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    recipient_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="notifications",
        foreign_keys=[recipient_user_id],
        lazy="select",
    )
    organization: Mapped[Optional["Organization"]] = relationship(
        "Organization",
        back_populates="notifications",
        foreign_keys=[organization_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Notification id={self.id} type={self.notification_type!r} "
            f"read={self.is_read}>"
        )


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    __table_args__ = (
        CheckConstraint(
            "kind IN ('vessel', 'cargo', 'berth', 'inventory')",
            name="ck_activity_logs_kind",
        ),
        Index("ix_activity_logs_port_time", "port_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    port_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id", ondelete="CASCADE"),
        nullable=True,
    )
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
    )
    actor_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    kind: Mapped[str] = mapped_column(String(30), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped[Optional["Port"]] = relationship(
        "Port",
        back_populates="activity_logs",
        foreign_keys=[port_id],
        lazy="select",
    )
    organization: Mapped[Optional["Organization"]] = relationship(
        "Organization",
        foreign_keys=[organization_id],
        lazy="select",
    )
    actor_user: Mapped[Optional["User"]] = relationship(
        "User",
        foreign_keys=[actor_user_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<ActivityLog id={self.id} kind={self.kind!r} "
            f"port={self.port_id} at={self.created_at}>"
        )
