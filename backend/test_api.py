import unittest
from app import create_app
from models import db, Product


class UltronPCBackendTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app({
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        })
        self.client = self.app.test_client()

    def test_product_crud_and_filters(self):
        res = self.client.post(
            "/api/products",
            json={
                "name": "RTX 4070 Ti Super",
                "brand": "MSI",
                "category": "GPUs",
                "price_brl": 5699.90,
                "stock": 5,
                "specs": "16GB GDDR6X | Boost 2610 MHz",
                "featured": True,
            },
        )
        self.assertEqual(res.status_code, 201)
        gpu = res.get_json()
        gpu_id = gpu["id"]

        res2 = self.client.post(
            "/api/products",
            json={
                "name": "Mousepad Artisan Zero",
                "brand": "Artisan",
                "category": "Periféricos",
                "price_brl": 499.00,
                "stock": 0,
                "specs": "XL Soft | 490x420mm",
            },
        )
        self.assertEqual(res2.status_code, 201)

        list_res = self.client.get("/api/products")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(list_res.get_json()["count"], 2)

        filtered = self.client.get("/api/products?category=GPUs&in_stock=true&search=4070")
        self.assertEqual(filtered.status_code, 200)
        data = filtered.get_json()
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["products"][0]["name"], "RTX 4070 Ti Super")

        upd = self.client.put(
            f"/api/products/{gpu_id}",
            json={"price_brl": 5299.00, "stock": 9},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.get_json()["price_brl"], 5299.00)
        self.assertEqual(upd.get_json()["stock"], 9)

        order_res = self.client.post(
            "/api/orders",
            json={
                "customer_name": "Player Teste",
                "cep": "01310-100",
                "address": "Av. Paulista, 1000",
                "city": "São Paulo",
                "state": "SP",
                "shipping_brl": 25.00,
                "coupon_code": "ULTRON10",
                "items": [{"product_id": gpu_id, "quantity": 1}],
            },
        )
        self.assertEqual(order_res.status_code, 201)
        order = order_res.get_json()
        self.assertEqual(order["discount_brl"], 529.9)
        self.assertEqual(order["total_brl"], round(5299.0 - 529.9 + 25.0, 2))

        with self.app.app_context():
            refreshed = db.session.get(Product, gpu_id)
            self.assertEqual(refreshed.stock, 8)

        orders_filtered = self.client.get("/api/orders?status=Processando")
        self.assertEqual(orders_filtered.get_json()["count"], 1)

        patch_res = self.client.patch(
            f"/api/orders/{order['id']}",
            json={"status": "Enviado"},
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.get_json()["status"], "Enviado")


if __name__ == "__main__":
    unittest.main()
