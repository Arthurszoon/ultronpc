import os
from PIL import Image, ImageDraw, ImageFont
from models import db, Product, Order, OrderItem


SEED_PRODUCTS = [
    {
        "slug": "rtx-4080-super",
        "name": "NVIDIA GeForce RTX 4080 Super ROG Strix",
        "brand": "ASUS ROG",
        "category": "GPUs",
        "price_brl": 7899.90,
        "stock": 6,
        "specs": "16GB GDDR6X | 256-bit | Boost 2640 MHz | PCIe 4.0 | 3x Axial-Tech Fans",
        "description": "Placa de vídeo entusiasta para jogos em 4K Ultra com Ray Tracing e DLSS 3.5 Frame Generation.",
        "featured": True,
        "accent": (0, 229, 255),
        "tag": "GPU 16GB GDDR6X",
    },
    {
        "slug": "ryzen-7-9800x3d",
        "name": "AMD Ryzen 7 9800X3D",
        "brand": "AMD",
        "category": "CPUs",
        "price_brl": 3299.00,
        "stock": 10,
        "specs": "8 Núcleos / 16 Threads | 5.2 GHz Boost | 96MB L3 3D V-Cache | Socket AM5",
        "description": "Processador referência para FPS competitivo com tecnologia 3D V-Cache de segunda geração.",
        "featured": True,
        "accent": (255, 90, 54),
        "tag": "AM5 • 3D V-CACHE",
    },
    {
        "slug": "ultron-titan-pc",
        "name": "PC Gamer Ultron Titan X1",
        "brand": "UltronPC",
        "category": "PCs Gamer",
        "price_brl": 12490.00,
        "stock": 3,
        "specs": "Ryzen 7 9800X3D | RTX 4080 Super | 32GB DDR5 6000MHz | SSD NVMe 2TB | Water Cooler 360mm",
        "description": "Máquina montada e testada pela equipe UltronPC com cable management premium e curva de fan otimizada.",
        "featured": True,
        "accent": (168, 85, 247),
        "tag": "BUILD COMPLETA 4K",
    },
    {
        "slug": "monitor-oled-240hz",
        "name": "Monitor Alienware AW2725DF QD-OLED 27\"",
        "brand": "Alienware",
        "category": "Monitores",
        "price_brl": 5499.00,
        "stock": 4,
        "specs": "27\" QHD 2560x1440 | 360Hz | 0.03ms GtG | QD-OLED | HDR True Black 400",
        "description": "Contraste infinito e fluidez extrema para e-sports e jogos AAA com cores calibradas de fábrica.",
        "featured": True,
        "accent": (0, 229, 255),
        "tag": "QD-OLED • 360HZ",
    },
    {
        "slug": "wooting-60he",
        "name": "Teclado Magnético Wooting 60HE+",
        "brand": "Wooting",
        "category": "Periféricos",
        "price_brl": 1499.00,
        "stock": 14,
        "specs": "Switches Lekker Hall Effect | Rapid Trigger | 60% ANSI | Cabo USB-C Coiled",
        "description": "Atuação ajustável de 0.1mm a 4.0mm com Rapid Trigger real para resposta instantânea.",
        "featured": False,
        "accent": (250, 204, 21),
        "tag": "RAPID TRIGGER",
    },
    {
        "slug": "gpro-superlight-2",
        "name": "Mouse Logitech G Pro X Superlight 2",
        "brand": "Logitech G",
        "category": "Periféricos",
        "price_brl": 899.90,
        "stock": 18,
        "specs": "60g | Sensor HERO 2 44K DPI | Polling 8000Hz | Switches LIGHTFORCE | 95h Bateria",
        "description": "Mouse sem fio ultraleve usado por pro-players de FPS em torneios internacionais.",
        "featured": False,
        "accent": (56, 189, 248),
        "tag": "60G • 8K POLLING",
    },
    {
        "slug": "rx-7800-xt",
        "name": "AMD Radeon RX 7800 XT Nitro+",
        "brand": "Sapphire",
        "category": "GPUs",
        "price_brl": 3899.00,
        "stock": 8,
        "specs": "16GB GDDR6 | 256-bit | Boost 2565 MHz | Tri-X Cooling | Dual BIOS",
        "description": "Excelente custo-benefício para 1440p no máximo com 16GB de VRAM e refrigeração silenciosa.",
        "featured": False,
        "accent": (244, 63, 94),
        "tag": "GPU 16GB • 1440P",
    },
    {
        "slug": "hyperx-cloud-iii",
        "name": "Headset HyperX Cloud III Wireless",
        "brand": "HyperX",
        "category": "Periféricos",
        "price_brl": 979.00,
        "stock": 0,
        "specs": "Drivers 53mm | DTS Spatial Audio | Até 120h Bateria | Microfone 10mm Removível",
        "description": "Conforto assinatura HyperX com autonomia de até 120 horas para longas sessões.",
        "featured": False,
        "accent": (239, 68, 68),
        "tag": "120H WIRELESS",
    },
]


def _generate_product_image(output_path: str, title: str, brand: str, tag: str, accent: tuple):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    if os.path.exists(output_path):
        return

    w, h = 640, 360
    green = (22, 163, 74)
    green_dark = (21, 128, 61)
    img = Image.new("RGB", (w, h), (244, 247, 245))
    draw = ImageDraw.Draw(img)

    # Fundo claro com faixa verde suave no centro (cantos livres para os selos do app)
    draw.rounded_rectangle([(40, 70), (w - 40, h - 70)], radius=24, fill=green)
    draw.rounded_rectangle([(40, 77), (w - 40, h - 70)], radius=24, fill=(255, 255, 255))

    font_lg = ImageFont.load_default(size=28)
    font_md = ImageFont.load_default(size=18)
    font_sm = ImageFont.load_default(size=15)

    def centered(y, text, font, fill):
        tw = draw.textlength(text, font=font)
        draw.text(((w - tw) / 2, y), text, fill=fill, font=font)

    # Quebra do título em linhas
    words = title.split()
    lines = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) <= 30:
            current = candidate
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    lines = lines[:2]

    centered(100, brand.upper(), font_md, green_dark)
    y_pos = 134 if len(lines) > 1 else 152
    for line in lines:
        centered(y_pos, line, font_lg, (15, 23, 42))
        y_pos += 36

    # Etiqueta inferior
    tag = tag.replace("•", "|")  # a fonte padrão não tem o caractere "•"
    tw = draw.textlength(tag, font=font_sm)
    pill_w = tw + 36
    x0 = (w - pill_w) / 2
    draw.rounded_rectangle([(x0, 230), (x0 + pill_w, 262)], radius=16, fill=(220, 252, 231))
    draw.text((x0 + 18, 238), tag, fill=green_dark, font=font_sm)

    img.save(output_path, format="PNG")


def seed_database(static_dir: str):
    products_img_dir = os.path.join(static_dir, "products")
    for item in SEED_PRODUCTS:
        img_file = os.path.join(products_img_dir, f"{item['slug']}.png")
        _generate_product_image(
            img_file,
            item["name"],
            item["brand"],
            item["tag"],
            item["accent"],
        )

    if Product.query.count() == 0:
        created_products = []
        for item in SEED_PRODUCTS:
            product = Product(
                name=item["name"],
                brand=item["brand"],
                category=item["category"],
                price_brl=item["price_brl"],
                stock=item["stock"],
                specs=item["specs"],
                description=item["description"],
                image_url=f"/api/images/{item['slug']}.png",
                featured=item["featured"],
            )
            db.session.add(product)
            created_products.append(product)
        db.session.flush()

        if Order.query.count() == 0 and created_products:
            gpu = created_products[0]
            mouse = created_products[5]
            subtotal = gpu.price_brl + mouse.price_brl
            order = Order(
                customer_name="Arthur Rocha",
                cep="01310-100",
                address="Av. Paulista, 1578 - Bela Vista",
                city="São Paulo",
                state="SP",
                latitude=-23.5614,
                longitude=-46.6559,
                shipping_brl=29.90,
                discount_brl=0.0,
                coupon_code="",
                total_brl=round(subtotal + 29.90, 2),
                status="Enviado",
            )
            db.session.add(order)
            db.session.flush()
            db.session.add(
                OrderItem(
                    order_id=order.id,
                    product_id=gpu.id,
                    product_name=gpu.name,
                    quantity=1,
                    unit_price_brl=gpu.price_brl,
                )
            )
            db.session.add(
                OrderItem(
                    order_id=order.id,
                    product_id=mouse.id,
                    product_name=mouse.name,
                    quantity=1,
                    unit_price_brl=mouse.price_brl,
                )
            )
        db.session.commit()
