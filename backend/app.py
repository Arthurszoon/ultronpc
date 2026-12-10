import os
import re
import time
from datetime import datetime, timezone
import requests
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from sqlalchemy import or_

from models import db, Product, Order, OrderItem
from seed import seed_database

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "ultronpc.db")
STATIC_DIR = os.path.join(BASE_DIR, "static")

# Simple in-memory cache for USD-BRL exchange rate (5 minutes)
_rate_cache = {"rate": None, "fetched_at": 0.0, "source": ""}


def create_app(test_config=None):
    app = Flask(__name__)
    db_uri_path = DB_PATH.replace("\\", "/")
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_uri_path}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB (for camera base64 photos)

    if test_config:
        app.config.update(test_config)

    CORS(app, resources={r"/*": {"origins": "*"}})
    db.init_app(app)

    with app.app_context():
        db.create_all()
        if not app.config.get("TESTING"):
            seed_database(STATIC_DIR)

    # ------------------------------------------------------------------
    # Health & Diagnostics
    # ------------------------------------------------------------------
    @app.get("/api/health")
    def health():
        return jsonify({
            "status": "ok",
            "service": "UltronPC API",
            "products_count": Product.query.count(),
            "orders_count": Order.query.count(),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

    @app.get("/api/images/<path:filename>")
    def serve_product_image(filename):
        products_dir = os.path.join(STATIC_DIR, "products")
        return send_from_directory(products_dir, filename)

    # ------------------------------------------------------------------
    # Products CRUD + Filtered Listing
    # ------------------------------------------------------------------
    @app.get("/api/products")
    def list_products():
        query = Product.query

        category = request.args.get("category", "").strip()
        if category and category.lower() != "todos":
            query = query.filter(Product.category == category)

        search = request.args.get("search", "").strip()
        if search:
            pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Product.name.ilike(pattern),
                    Product.brand.ilike(pattern),
                    Product.specs.ilike(pattern),
                    Product.category.ilike(pattern),
                )
            )

        min_price = request.args.get("min_price", type=float)
        if min_price is not None:
            query = query.filter(Product.price_brl >= min_price)

        max_price = request.args.get("max_price", type=float)
        if max_price is not None:
            query = query.filter(Product.price_brl <= max_price)

        in_stock = request.args.get("in_stock", "").strip().lower()
        if in_stock in ("true", "1", "yes"):
            query = query.filter(Product.stock > 0)
        elif in_stock in ("false", "0", "no"):
            query = query.filter(Product.stock == 0)

        featured = request.args.get("featured", "").strip().lower()
        if featured in ("true", "1", "yes"):
            query = query.filter(Product.featured.is_(True))

        sort = request.args.get("sort", "newest").strip()
        if sort == "price_asc":
            query = query.order_by(Product.price_brl.asc())
        elif sort == "price_desc":
            query = query.order_by(Product.price_brl.desc())
        elif sort == "name":
            query = query.order_by(Product.name.asc())
        else:
            query = query.order_by(Product.featured.desc(), Product.id.desc())

        products = query.all()
        return jsonify({
            "count": len(products),
            "products": [p.to_dict() for p in products],
        })

    @app.get("/api/products/<int:product_id>")
    def get_product(product_id):
        product = db.session.get(Product, product_id)
        if not product:
            return jsonify({"error": "Produto não encontrado."}), 404
        return jsonify(product.to_dict())

    @app.post("/api/products")
    def create_product():
        data = request.get_json(silent=True) or {}

        name = str(data.get("name", "")).strip()
        brand = str(data.get("brand", "")).strip()
        category = str(data.get("category", "")).strip()
        specs = str(data.get("specs", "")).strip()

        if not name or not brand or not category or not specs:
            return jsonify({
                "error": "Campos obrigatórios: name, brand, category e specs."
            }), 400

        try:
            price_brl = float(data.get("price_brl", 0))
            stock = int(data.get("stock", 0))
        except (TypeError, ValueError):
            return jsonify({"error": "price_brl e stock devem ser numéricos."}), 400

        if price_brl <= 0:
            return jsonify({"error": "price_brl deve ser maior que zero."}), 400
        if stock < 0:
            return jsonify({"error": "stock não pode ser negativo."}), 400

        product = Product(
            name=name,
            brand=brand,
            category=category,
            price_brl=round(price_brl, 2),
            stock=stock,
            specs=specs,
            description=str(data.get("description", "")).strip(),
            image_url=str(data.get("image_url", "")).strip(),
            featured=bool(data.get("featured", False)),
        )
        db.session.add(product)
        db.session.commit()
        return jsonify(product.to_dict()), 201

    @app.put("/api/products/<int:product_id>")
    def update_product(product_id):
        product = db.session.get(Product, product_id)
        if not product:
            return jsonify({"error": "Produto não encontrado."}), 404

        data = request.get_json(silent=True) or {}

        for field in ("name", "brand", "category", "specs", "description", "image_url"):
            if field in data and data[field] is not None:
                value = str(data[field]).strip()
                if field in ("name", "brand", "category", "specs") and not value:
                    return jsonify({"error": f"Campo '{field}' não pode ser vazio."}), 400
                setattr(product, field, value)

        if "price_brl" in data and data["price_brl"] is not None:
            try:
                price_brl = float(data["price_brl"])
            except (TypeError, ValueError):
                return jsonify({"error": "price_brl inválido."}), 400
            if price_brl <= 0:
                return jsonify({"error": "price_brl deve ser maior que zero."}), 400
            product.price_brl = round(price_brl, 2)

        if "stock" in data and data["stock"] is not None:
            try:
                stock = int(data["stock"])
            except (TypeError, ValueError):
                return jsonify({"error": "stock inválido."}), 400
            if stock < 0:
                return jsonify({"error": "stock não pode ser negativo."}), 400
            product.stock = stock

        if "featured" in data:
            product.featured = bool(data["featured"])

        db.session.commit()
        return jsonify(product.to_dict())

    @app.delete("/api/products/<int:product_id>")
    def delete_product(product_id):
        product = db.session.get(Product, product_id)
        if not product:
            return jsonify({"error": "Produto não encontrado."}), 404
        db.session.delete(product)
        db.session.commit()
        return jsonify({"deleted": True, "id": product_id})

    # ------------------------------------------------------------------
    # Orders CRUD + Filtering
    # ------------------------------------------------------------------
    @app.get("/api/orders")
    def list_orders():
        query = Order.query

        status = request.args.get("status", "").strip()
        if status and status.lower() != "todos":
            query = query.filter(Order.status == status)

        search = request.args.get("search", "").strip()
        if search:
            if search.isdigit():
                query = query.filter(
                    or_(
                        Order.id == int(search),
                        Order.customer_name.ilike(f"%{search}%"),
                    )
                )
            else:
                query = query.filter(
                    or_(
                        Order.customer_name.ilike(f"%{search}%"),
                        Order.city.ilike(f"%{search}%"),
                    )
                )

        orders = query.order_by(Order.id.desc()).all()
        return jsonify({
            "count": len(orders),
            "orders": [o.to_dict() for o in orders],
        })

    @app.post("/api/orders")
    def create_order():
        data = request.get_json(silent=True) or {}
        customer_name = str(data.get("customer_name", "")).strip()
        items_payload = data.get("items", [])

        if not customer_name:
            return jsonify({"error": "Informe o nome do cliente."}), 400
        if not isinstance(items_payload, list) or len(items_payload) == 0:
            return jsonify({"error": "O carrinho está vazio."}), 400

        subtotal = 0.0
        order_items = []

        for entry in items_payload:
            product_id = entry.get("product_id")
            try:
                qty = int(entry.get("quantity", 1))
            except (TypeError, ValueError):
                return jsonify({"error": "Quantidade inválida no carrinho."}), 400

            if qty <= 0:
                return jsonify({"error": "Quantidade deve ser maior que zero."}), 400

            product = db.session.get(Product, product_id)
            if not product:
                return jsonify({"error": f"Produto ID {product_id} não encontrado."}), 404
            if product.stock < qty:
                return jsonify({
                    "error": f"Estoque insuficiente para {product.name} (disponível: {product.stock})."
                }), 400

            product.stock -= qty
            subtotal += product.price_brl * qty
            order_items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    quantity=qty,
                    unit_price_brl=product.price_brl,
                )
            )

        try:
            shipping_brl = max(0.0, float(data.get("shipping_brl", 0.0)))
        except (TypeError, ValueError):
            shipping_brl = 0.0

        coupon_code = str(data.get("coupon_code", "")).strip().upper()
        discount_brl = 0.0
        if coupon_code == "ULTRON10":
            discount_brl = round(subtotal * 0.10, 2)
        elif coupon_code == "GAMER5":
            discount_brl = round(subtotal * 0.05, 2)

        total_brl = round(max(0.0, subtotal - discount_brl + shipping_brl), 2)

        order = Order(
            customer_name=customer_name,
            cep=str(data.get("cep", "")).strip(),
            address=str(data.get("address", "")).strip(),
            city=str(data.get("city", "")).strip(),
            state=str(data.get("state", "")).strip(),
            latitude=data.get("latitude"),
            longitude=data.get("longitude"),
            shipping_brl=round(shipping_brl, 2),
            discount_brl=discount_brl,
            coupon_code=coupon_code,
            total_brl=total_brl,
            status="Processando",
        )
        db.session.add(order)
        db.session.flush()

        for oi in order_items:
            oi.order_id = order.id
            db.session.add(oi)

        db.session.commit()
        return jsonify(order.to_dict()), 201

    @app.patch("/api/orders/<int:order_id>")
    def update_order_status(order_id):
        order = db.session.get(Order, order_id)
        if not order:
            return jsonify({"error": "Pedido não encontrado."}), 404

        data = request.get_json(silent=True) or {}
        new_status = str(data.get("status", "")).strip()
        allowed = {"Processando", "Em Separação", "Enviado", "Entregue", "Cancelado"}
        if new_status not in allowed:
            return jsonify({
                "error": f"Status inválido. Permitidos: {', '.join(sorted(allowed))}"
            }), 400

        order.status = new_status
        db.session.commit()
        return jsonify(order.to_dict())

    # ------------------------------------------------------------------
    # External API Integrations (AwesomeAPI / Frankfurter & ViaCEP)
    # ------------------------------------------------------------------
    @app.get("/api/external/exchange-rate")
    def get_exchange_rate():
        now = time.time()
        if _rate_cache["rate"] and (now - _rate_cache["fetched_at"] < 300):
            return jsonify({
                "pair": "USD-BRL",
                "usd_brl": _rate_cache["rate"],
                "source": _rate_cache["source"],
                "cached": True,
            })

        # Primary: AwesomeAPI (Brazilian financial quote API)
        try:
            resp = requests.get(
                "https://economia.awesomeapi.com.br/json/last/USD-BRL",
                timeout=6,
            )
            if resp.ok:
                payload = resp.json()
                bid = float(payload["USDBRL"]["bid"])
                _rate_cache.update({"rate": round(bid, 4), "fetched_at": now, "source": "AwesomeAPI"})
                return jsonify({
                    "pair": "USD-BRL",
                    "usd_brl": _rate_cache["rate"],
                    "source": "AwesomeAPI",
                    "cached": False,
                })
        except Exception:
            pass

        # Secondary fallback: Frankfurter API
        try:
            resp = requests.get(
                "https://api.frankfurter.app/latest?from=USD&to=BRL",
                timeout=6,
            )
            if resp.ok:
                payload = resp.json()
                rate = float(payload["rates"]["BRL"])
                _rate_cache.update({"rate": round(rate, 4), "fetched_at": now, "source": "Frankfurter API"})
                return jsonify({
                    "pair": "USD-BRL",
                    "usd_brl": _rate_cache["rate"],
                    "source": "Frankfurter API",
                    "cached": False,
                })
        except Exception:
            pass

        return jsonify({
            "pair": "USD-BRL",
            "usd_brl": 5.85,
            "source": "Fallback Local",
            "cached": False,
        })

    @app.get("/api/external/cep/<cep>")
    def lookup_cep(cep):
        digits = re.sub(r"\D", "", cep)
        if len(digits) != 8:
            return jsonify({"error": "CEP deve conter 8 dígitos."}), 400

        try:
            resp = requests.get(f"https://viacep.com.br/ws/{digits}/json/", timeout=6)
            if not resp.ok:
                return jsonify({"error": "Erro ao consultar ViaCEP."}), 502
            data = resp.json()
            if data.get("erro"):
                return jsonify({"error": "CEP não encontrado no ViaCEP."}), 404
            return jsonify({
                "cep": data.get("cep", digits),
                "logradouro": data.get("logradouro", ""),
                "bairro": data.get("bairro", ""),
                "localidade": data.get("localidade", ""),
                "uf": data.get("uf", ""),
                "source": "ViaCEP",
            })
        except Exception as exc:
            return jsonify({"error": f"Falha na API externa ViaCEP: {exc}"}), 502

    return app

