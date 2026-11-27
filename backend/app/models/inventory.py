"""
inventory.py – Warehouse, InventoryLot, InventoryTransaction

Relationships:
  Warehouse
  ├── port                  → Port
  ├── lots                  → List[InventoryLot]
  └── transactions          → List[InventoryTransaction]

  InventoryLot
  ├── port                  → Port
  ├── warehouse             → Warehouse
  ├── cargo                 → CargoItem (optional)
  └── transactions          → List[InventoryTransaction]

  InventoryTransaction
  ├── port                  → Port
  ├── warehouse             → Warehouse
  ├── lot                   → InventoryLot (optional)
  ├── cargo                 → CargoItem (optional)
  └── recorded_by_user      → User (optional)
"""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.port import Port
    from app.models.cargo import CargoItem
    from app.models.user import User


class Warehouse(Base):
    __tablename__ = "warehouses"

    __table_args__ = (
        UniqueConstraint("port_id", "name", name="uq_warehouses_port_name"),
        CheckConstraint(
            "storage_kind IN ('Warehouse', 'Container Yard', 'Open Yard', 'Tank Farm')",
            name="ck_warehouses_kind",
        ),
        CheckConstraint("capacity_tons > 0", name="ck_warehouses_capacity"),
        CheckConstraint(
            "cardinality(allowed_categories) >= 1",
            name="ck_warehouses_categories",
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
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    storage_kind: Mapped[str] = mapped_column(String(40), nullable=False)
    capacity_tons: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    allowed_categories: Mapped[List[str]] = mapped_column(
        ARRAY(String(60)), nullable=False
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="warehouses",
        lazy="select",
    )
    lots: Mapped[List["InventoryLot"]] = relationship(
        "InventoryLot",
        back_populates="warehouse",
        cascade="all, delete-orphan",
        lazy="select",
    )
    transactions: Mapped[List["InventoryTransaction"]] = relationship(
        "InventoryTransaction",
        back_populates="warehouse",
        foreign_keys="InventoryTransaction.warehouse_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Warehouse id={self.id} port={self.port_id} "
            f"name={self.name!r} kind={self.storage_kind!r}>"
        )


class InventoryLot(Base):
    __tablename__ = "inventory_lots"

    __table_args__ = (
        CheckConstraint("quantity_tons >= 0", name="ck_inventory_lots_qty"),
        CheckConstraint("free_days >= 0", name="ck_inventory_lots_free_days"),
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
    warehouse_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    cargo_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cargo_items.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    quantity_tons: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    location_detail: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    free_days: Mapped[int] = mapped_column(Integer, nullable=False, server_default="14")
    stored_since: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="inventory_lots",
        foreign_keys=[port_id],
        lazy="select",
    )
    warehouse: Mapped["Warehouse"] = relationship(
        "Warehouse",
        back_populates="lots",
        lazy="select",
    )
    cargo: Mapped[Optional["CargoItem"]] = relationship(
        "CargoItem",
        back_populates="inventory_lots",
        foreign_keys=[cargo_id],
        lazy="select",
    )
    transactions: Mapped[List["InventoryTransaction"]] = relationship(
        "InventoryTransaction",
        back_populates="lot",
        foreign_keys="InventoryTransaction.lot_id",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<InventoryLot id={self.id} warehouse={self.warehouse_id} "
            f"category={self.category!r} qty={self.quantity_tons}>"
        )


class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    __table_args__ = (
        CheckConstraint(
            "movement_type IN ('in', 'out')",
            name="ck_inventory_transactions_type",
        ),
        CheckConstraint("quantity_tons > 0", name="ck_inventory_transactions_qty"),
        Index("ix_inventory_transactions_port_time", "port_id", "occurred_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    port_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ports.id"),
        nullable=False,
    )
    warehouse_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    lot_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("inventory_lots.id", ondelete="SET NULL"),
        nullable=True,
    )
    cargo_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cargo_items.id", ondelete="SET NULL"),
        nullable=True,
    )
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    movement_type: Mapped[str] = mapped_column(String(10), nullable=False)
    quantity_tons: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    reference: Mapped[str] = mapped_column(String(120), nullable=False)
    recorded_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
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
    port: Mapped["Port"] = relationship(
        "Port",
        back_populates="inventory_transactions",
        foreign_keys=[port_id],
        lazy="select",
    )
    warehouse: Mapped["Warehouse"] = relationship(
        "Warehouse",
        back_populates="transactions",
        foreign_keys=[warehouse_id],
        lazy="select",
    )
    lot: Mapped[Optional["InventoryLot"]] = relationship(
        "InventoryLot",
        back_populates="transactions",
        foreign_keys=[lot_id],
        lazy="select",
    )
    cargo: Mapped[Optional["CargoItem"]] = relationship(
        "CargoItem",
        foreign_keys=[cargo_id],
        lazy="select",
    )
    recorded_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="inventory_transactions",
        foreign_keys=[recorded_by_user_id],
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<InventoryTransaction id={self.id} type={self.movement_type!r} "
            f"qty={self.quantity_tons} at={self.occurred_at}>"
        )
