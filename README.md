# UltronPC — Loja Mobile de Equipamentos Gamers

Projeto desenvolvido para a disciplina **NAP 02 — Projeto de Desenvolvimento**.  
O **UltronPC** é uma aplicação mobile completa para venda e gerenciamento de equipamentos gamers (placas de vídeo, processadores, PCs montados, monitores e periféricos), integrando interface mobile em **React Native (Expo)**, backend REST em **Python (Flask)**, persistência em **SQLite**, consumo de **APIs externas** e **recursos nativos do dispositivo móvel**.

---

## Requisitos Atendidos (NAP 02)

1. **Interface e Navegação (5 telas distintas e funcionais):**
   - **Loja / Catálogo (`CatalogScreen`)**: listagem de produtos, busca textual, filtros por categoria, estoque, destaques, ordenação e faixa de preço; exibe preço em R$ e conversão em tempo real para US$.
   - **Detalhes do Equipamento (`ProductDetailScreen`)**: especificações técnicas completas, estoque, adição ao carrinho, edição e remoção.
   - **Cadastrar / Editar Equipamento (`ManageProductScreen`)**: formulário completo para cadastro e atualização de registros no banco, com captura de foto pela câmera ou galeria.
   - **Carrinho & Checkout (`CartCheckoutScreen`)**: controle de itens salvo localmente, cupom por sensor de movimento, busca de endereço via CEP, cálculo de frete por GPS e finalização de pedido.
   - **Pedidos & Sistema (`OrdersConfigScreen`)**: histórico de pedidos com filtro por status e busca, avanço/atualização de status e painel de configuração da URL da API + testes nativos.

2. **Backend (API REST em Flask):**
   - API RESTful estruturada com `Flask`, `Flask-CORS` e `Flask-SQLAlchemy` comunicando-se com o aplicativo mobile via JSON/HTTP(S).

3. **Banco de Dados (SQLite + SQLAlchemy):**
   - **Cadastro de registros:** `POST /api/products` e `POST /api/orders`
   - **Atualização de registros:** `PUT /api/products/<id>` e `PATCH /api/orders/<id>`
   - **Listagem de registros:** `GET /api/products` e `GET /api/orders`
   - **Listagem com aplicação de filtros:** `GET /api/products?category=...&search=...&in_stock=...&featured=...&max_price=...&sort=...` e `GET /api/orders?status=...&search=...`

4. **Integração com APIs Externas:**
   - **AwesomeAPI (`economia.awesomeapi.com.br`)** (com fallback para **Frankfurter API**): obtém a cotação atual do dólar (`USD-BRL`) para exibir os preços convertidos em dólar em tempo real na loja.
   - **ViaCEP (`viacep.com.br`)**: preenche automaticamente logradouro, bairro, cidade e UF no checkout a partir do CEP informado.

5. **Recursos Nativos do Dispositivo Móvel (5 recursos integrados):**
   - **Câmera / Galeria (`expo-image-picker`)**: fotografar ou selecionar imagem de equipamentos ao cadastrar/editar produtos.
   - **Geolocalização GPS (`expo-location`)**: obter latitude/longitude e cidade para cálculo dinâmico de frete até o centro de distribuição.
   - **Armazenamento Local (`@react-native-async-storage/async-storage`)**: persistência local de carrinho, favoritos, cupom desbloqueado e URL do servidor.
   - **Notificações Locais (`expo-notifications`)**: alertas nativos ao confirmar pedido, avançar status ou cadastrar/editar equipamento.
   - **Sensor de Movimento / Acelerômetro + Vibração (`expo-sensors` + `expo-haptics`)**: agite o celular na tela de carrinho para desbloquear o cupom de 10% OFF (`ULTRON10`) com feedback tátil.

---

## Tecnologias Utilizadas

- **Frontend Mobile:** React Native, Expo (compatível com **Expo Snack** e **Expo Go**), `@expo/vector-icons`, `expo-image-picker`, `expo-location`, `expo-notifications`, `expo-sensors`, `expo-haptics`, `@react-native-async-storage/async-storage`
- **Backend:** Python 3.13, Flask 3.1, Flask-CORS, Flask-SQLAlchemy, Requests, PyNgrok
- **Banco de Dados:** SQLite (`backend/ultronpc.db`, criado e populado automaticamente na primeira execução)
- **APIs Externas:** AwesomeAPI (USD/BRL), Frankfurter API (fallback), ViaCEP

---

## Estrutura do Projeto

```text
ultronpc/
├── backend/
│   ├── app.py              # Rotas da API REST, filtros e integrações externas
│   ├── models.py           # Modelos SQLAlchemy (Product, Order, OrderItem)
│   ├── seed.py             # Carga inicial de 8 produtos gamers + 1 pedido + imagens PNG
│   ├── run.py              # Inicialização do servidor (rede local Wi-Fi e opção --tunnel ngrok)
│   ├── test_api.py         # Testes automatizados da API e banco de dados
│   └── requirements.txt
├── mobile/
│   ├── App.js              # Navegação principal, estado global e barra inferior
│   ├── index.js
│   ├── package.json
│   ├── app.json
│   └── src/
│       ├── theme.js
│       ├── services/
│       │   ├── api.js      # Cliente HTTP, filtros e APIs externas (AwesomeAPI / ViaCEP)
│       │   └── device.js   # Câmera, GPS, AsyncStorage, Notificações, Acelerômetro e Haptics
│       └── screens/
│           ├── CatalogScreen.js
│           ├── ProductDetailScreen.js
│           ├── ManageProductScreen.js
│           ├── CartCheckoutScreen.js
│           └── OrdersConfigScreen.js
└── README.md
```

---

## Instruções para Execução

### 1. Subir o Backend (Python + Flask + SQLite)

No terminal, entre na pasta `backend/`:

```powershell
cd d:\ARTHUR\PROGRAMA\ultronpc\backend
pip install -r requirements.txt
python run.py
```

Ao iniciar, o servidor exibirá no terminal:
- **Rede Wi-Fi:** `http://SEU_IP_LOCAL:5000` (use este endereço se o celular e o PC estiverem no mesmo Wi-Fi com **Expo Go**).

#### Opção com Túnel HTTPS Público (recomendado para Expo Snack Online / outra rede)
Se você tiver uma conta gratuita no [ngrok](https://ngrok.com/) com token configurado:

```powershell
$env:NGROK_AUTHTOKEN="SEU_TOKEN_AQUI"
python run.py --tunnel
```

O terminal exibirá a URL `https://xxxx.ngrok-free.app` pronta para colar no aplicativo.

### 2. Executar os Testes do Backend

```powershell
cd d:\ARTHUR\PROGRAMA\ultronpc\backend
python test_api.py
```

### 3. Executar o App Mobile no Expo Snack Online + Expo Go

1. Suba este repositório no **GitHub** (ou acesse [snack.expo.dev](https://snack.expo.dev/)).
2. No Expo Snack, clique em **Import git repository** e aponte para a pasta `/mobile` do seu repositório (ou copie os arquivos de `mobile/` para o Snack).
3. Selecione a versão mais recente do **Expo SDK** no canto inferior direito do Snack e aguarde o carregamento das dependências.
4. Abra o aplicativo **Expo Go** no seu celular Android/iOS e leia o **QR Code** exibido no Expo Snack.
5. No app **UltronPC** aberto no celular, vá na aba **Pedidos** -> botão **API** (ou toque no indicador no topo da Loja), informe a URL do seu backend (`http://SEU_IP_LOCAL:5000` ou `https://xxxx.ngrok-free.app`) e toque em **Salvar e Testar API**.

---

## Roteiro Sugerido para o Vídeo de Apresentação

1. **Contextualização e finalidade:** apresentar a loja gamer **UltronPC** e o problema resolvido (gestão de catálogo gamer, compra mobile, cotação em dólar e entrega com frete inteligente).
2. **Arquitetura e tecnologias:** mostrar a estrutura `mobile/` (React Native + Expo) conectada ao `backend/` (Flask + SQLAlchemy + SQLite) e às APIs externas (AwesomeAPI + ViaCEP).
3. **Interfaces e navegação:** navegar pelas 5 telas (Loja, Detalhes, Cadastrar/Editar, Carrinho/Checkout e Pedidos/Sistema).
4. **Demonstração prática dos requisitos:**
   - Filtrar produtos por categoria, busca e estoque na **Loja** e mostrar a cotação **USD/BRL** da API externa.
   - Cadastrar um novo produto tirando uma foto real com a **Câmera** do celular e editar um registro existente.
   - No **Carrinho**, agitar o celular (**Acelerômetro**) para ganhar o cupom `ULTRON10`, consultar endereço pelo **ViaCEP**, calcular o frete pelo **GPS** e finalizar o pedido disparando a **Notificação Local**.
   - Na aba **Pedidos**, filtrar os pedidos e avançar o status de um pedido salvo no SQLite.
