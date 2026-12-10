from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utc_now():
    return datetime.now(timezone.utc)


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    brand = db.Column(db.String(80), nullable=False)
    category = db.Column(db.String(50), nullable=False, index=True)
    price_brl = db.Column(db.Float, nullable=False)
    stock = db.Column(db.Integer, nullable=False, default=0)
    specs = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text, nullable=True, default="")
    image_url = db.Column(db.Text, nullable=True, default="")
    featured = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "brand": self.brand,
            "category": self.category,
            "price_brl": round(float(self.price_brl), 2),
            "stock": int(self.stock),
            "specs": self.specs,
            "description": self.description or "",
            "image_url": self.image_url or "",
            "featured": bool(self.featured),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    customer_name = db.Column(db.String(120), nullable=False)
    cep = db.Column(db.String(20), nullable=True, default="")
    address = db.Column(db.String(255), nullable=True, default="")
    city = db.Column(db.String(100), nullable=True, default="")
    state = db.Column(db.String(10), nullable=True, default="")
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    shipping_brl = db.Column(db.Float, nullable=False, default=0.0)
    discount_brl = db.Column(db.Float, nullable=False, default=0.0)
    coupon_code = db.Column(db.String(40), nullable=True, default="")
    total_brl = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(40), nullable=False, default="Processando", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    items = db.relationship(
        "OrderItem",
        backref="order",
        lazy=True,
        cascade="all, delete-orphan",
    )

    def to_dict(self):
        return {
            "id": self.id,
            "customer_name": self.customer_name,
            "cep": self.cep or "",
            "address": self.address or "",
            "city": self.city or "",
            "state": self.state or "",
            "latitude": self.latitude,
            "longitude": self.longitude,
            "shipping_brl": round(float(self.shipping_brl), 2),
            "discount_brl": round(float(self.discount_brl), 2),
            "coupon_code": self.coupon_code or "",
            "total_brl": round(float(self.total_brl), 2),
            "status": self.status,
            "items": [item.to_dict() for item in self.items],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=True)
    product_name = db.Column(db.String(150), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    unit_price_brl = db.Column(db.Float, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "product_name": self.product_name,
            "quantity": int(self.quantity),
            "unit_price_brl": round(float(self.unit_price_brl), 2),
        }
