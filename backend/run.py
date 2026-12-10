import argparse
import os
import socket
from app import create_app

app = create_app()


def get_local_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"


def main():
    parser = argparse.ArgumentParser(description="Executa o servidor Flask da UltronPC.")
    parser.add_argument("--host", default="0.0.0.0", help="Host de escuta (padrão: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=5000, help="Porta HTTP (padrão: 5000)")
    parser.add_argument(
        "--tunnel",
        action="store_true",
        help="Abre um túnel HTTPS público via pyngrok (requer NGROK_AUTHTOKEN configurado)",
    )
    args = parser.parse_args()

    local_ip = get_local_ip()
    print("=" * 60)
    print("  ULTRONPC BACKEND API")
    print("=" * 60)
    print(f"  Localhost : http://127.0.0.1:{args.port}")
    print(f"  Rede Wi-Fi: http://{local_ip}:{args.port}  <-- Use no Expo Go (mesmo Wi-Fi)")

    if args.tunnel:
        try:
            from pyngrok import ngrok

            token = os.environ.get("NGROK_AUTHTOKEN")
            if token:
                ngrok.set_auth_token(token)
            public_url = ngrok.connect(args.port, "http").public_url
            print(f"  Túnel HTTPS: {public_url}  <-- Use no Expo Snack Online")
        except Exception as exc:
            print(f"  [Aviso] Não foi possível abrir túnel ngrok: {exc}")
            print("  Defina NGROK_AUTHTOKEN ou use o endereço da rede Wi-Fi no mesmo Wi-Fi.")

    print("=" * 60)
    app.run(host=args.host, port=args.port, debug=False)


if __name__ == "__main__":
    main()
