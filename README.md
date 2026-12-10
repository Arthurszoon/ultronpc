# UltronPC

Aplicativo mobile de e-commerce de hardware e periféricos gamers desenvolvido para a disciplina **NAP 02 — Projeto de Desenvolvimento**.

O projeto conta com um aplicativo **React Native (Expo)** conectado a uma API REST em **Python (Flask)** com banco de dados **SQLite**, integração com serviços de cotação do dólar e busca de CEP, além de câmera, GPS, armazenamento local, notificações e acelerômetro.

## Funcionalidades

- **Catálogo (`CatalogScreen`)**: listagem de produtos com busca, filtro por categoria, disponibilidade em estoque, destaques, faixa de preço, ordenação e exibição do preço em R$ e US$.
- **Detalhes do Produto (`ProductDetailScreen`)**: visualização das especificações técnicas, estoque, favoritos, edição, exclusão e adição ao carrinho.
- **Cadastro e Edição (`ManageProductScreen`)**: criação e atualização de produtos com foto capturada pela câmera ou selecionada da galeria.
- **Carrinho e Checkout (`CartCheckoutScreen`)**: carrinho persistido no aparelho, cupom de 10% (`ULTRON10`) ao agitar o celular, preenchimento automático de endereço por CEP, cálculo de frete por GPS e finalização de pedido.
- **Pedidos e Configurações (`OrdersConfigScreen`)**: acompanhamento de pedidos com filtro por status e busca, atualização de status e configuração da URL da API.

## Tecnologias

- **Mobile:** React Native, Expo, AsyncStorage, expo-image-picker, expo-location, expo-notifications, expo-sensors, expo-haptics
- **Backend:** Python, Flask, Flask-CORS, Flask-SQLAlchemy, Requests
- **Banco de dados:** SQLite (`backend/ultronpc.db`)
- **APIs consultadas:** AwesomeAPI / Frankfurter (cotação USD/BRL) e ViaCEP (endereço por CEP)

## Estrutura do Projeto

```text
ultronpc/
├── backend/
│   ├── app.py
│   ├── models.py
│   ├── seed.py
│   ├── run.py
│   ├── test_api.py
│   └── requirements.txt
├── mobile/
│   ├── App.js
│   ├── index.js
│   ├── package.json
│   ├── app.json
│   └── src/
│       ├── theme.js
│       ├── services/
│       │   ├── api.js
│       │   └── device.js
│       └── screens/
│           ├── CatalogScreen.js
│           ├── ProductDetailScreen.js
│           ├── ManageProductScreen.js
│           ├── CartCheckoutScreen.js
│           └── OrdersConfigScreen.js
└── README.md
```

## Como Executar

### Backend

```powershell
cd backend
pip install -r requirements.txt
python run.py
```

Para expor o servidor via túnel HTTPS (útil para testar fora da rede local):

```powershell
$env:NGROK_AUTHTOKEN="SEU_TOKEN"
python run.py --tunnel
```

### Testes da API

```powershell
cd backend
python test_api.py
```

### App Mobile (Expo Go / Expo Snack)

1. Importe a pasta `mobile/` no Expo Snack (ou execute `npx expo start` dentro de `mobile/`).
2. Abra o projeto no aplicativo **Expo Go** pelo QR Code.
3. Na aba **Pedidos** -> **API**, informe o endereço do servidor (`http://IP_LOCAL:5000` ou a URL do túnel) e toque em **Salvar e Testar API**.
