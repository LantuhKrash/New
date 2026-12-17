"""Локальный HTTP-сервер сайта с доставкой обращений по SMTP."""
import argparse
from email.message import EmailMessage
from getpass import getpass
import json
import os
import re
import smtplib
import ssl
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
SITE = ROOT
SITE_FILES = {'index.html', 'style.css', 'app.js', 'contacts.js', 'services.js'}
REQUEST_PATH = '/api/request'
DEFAULT_SENDER = 'c75146511@gmail.com'
DEFAULT_RECIPIENT = 'elizaveta.kasumova@yandex.ru'
MAX_REQUEST_BYTES = 16_384
MIME = {'.js': 'application/javascript', '.woff': 'font/woff', '.webp': 'image/webp',
        '.svg': 'image/svg+xml', '.css': 'text/css', '.html': 'text/html'}


def resolve_asset(url):
    path = unquote(urlsplit(url).path)
    if path.startswith('/dist/'):
        path = path[5:]
    if path == '/':
        path = '/index.html'
    parts = path.split('/')[1:]
    if any(not part or part.startswith('.') or '\\' in part or ':' in part for part in parts):
        return None
    if parts[0] != 'assets' and (len(parts) != 1 or parts[0] not in SITE_FILES):
        return None
    target = SITE.joinpath(*parts).resolve()
    if SITE not in target.parents or not target.is_file():
        return None
    return target


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        target = resolve_asset(self.path)
        if target is None:
            self.send_error(404)
            return
        data = target.read_bytes()
        mime = MIME.get(target.suffix.lower()) or guess_type(target.name)[0] or 'application/octet-stream'
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    do_HEAD = do_GET

    def reply(self, status, message):
        data = json.dumps({'message': message}, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != REQUEST_PATH:
            return self.reply(404, 'Адрес отправки не найден.')
        port = self.server.server_port
        if self.headers.get('Origin') not in {f'http://127.0.0.1:{port}', f'http://localhost:{port}'}:
            return self.reply(403, 'Откройте сайт через адрес локального сервера.')
        if self.headers.get_content_type() != 'application/json' or self.headers.get('Transfer-Encoding'):
            return self.reply(415, 'Неверный формат обращения.')
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= MAX_REQUEST_BYTES:
                return self.reply(413, 'Недопустимый размер обращения.')
            self.connection.settimeout(10)
            fields = parse_request(self.rfile.read(length))
        except (ValueError, TimeoutError):
            return self.reply(400, 'Проверьте имя, телефон и длину обращения.')
        if not self.server.mail_password:
            return self.reply(503, 'Почта не настроена. Перезапустите сайт и введите пароль приложения.')
        try:
            send_request(fields, self.server.mail_password)
        except smtplib.SMTPAuthenticationError:
            return self.reply(502, 'Gmail отклонил вход. Проверьте ящик и пароль приложения.')
        except (smtplib.SMTPException, OSError, ValueError):
            return self.reply(502, 'Не удалось подтвердить отправку. Проверьте почту или попробуйте позже.')
        return self.reply(200, 'Обращение принято почтовым сервером.')


def parse_request(raw):
    payload = json.loads(raw.decode('utf-8'))
    limits = {'person': 80, 'phone': 26, 'subject': 200, 'question': 1500}
    if not isinstance(payload, dict) or set(payload) != set(limits):
        raise ValueError('Invalid fields')
    for key, limit in limits.items():
        value = payload[key]
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError('Invalid field length')
        value.encode('utf-8')
        payload[key] = value.strip()
    if not any(char.isalpha() for char in payload['person']):
        raise ValueError('Invalid name')
    phone = payload['phone']
    if not re.fullmatch(r'\+?[0-9 ()-]+', phone) or not 7 <= sum(c.isdigit() for c in phone) <= 15:
        raise ValueError('Invalid phone')
    return payload


def send_request(fields, password):
    sender = os.getenv('PRAVO_SMTP_USER') or DEFAULT_SENDER
    recipient = os.getenv('PRAVO_MAIL_TO') or DEFAULT_RECIPIENT
    message = EmailMessage()
    message['From'] = sender
    message['To'] = recipient
    message['Subject'] = 'Новое обращение с сайта «Право & Дело»'
    message.set_content(
        f"Имя: {fields['person']}\nТелефон: {fields['phone']}\n"
        f"Тема: {fields['subject'] or 'Не выбрана'}\n\n"
        f"{fields['question'] or 'Описание не указано.'}"
    )
    smtp = smtplib.SMTP_SSL('smtp.gmail.com', 465, context=ssl.create_default_context(), timeout=12)
    try:
        smtp.login(sender, ''.join(password.split()))
        smtp.send_message(message)
    finally:
        smtp.close()


def main():
    parser = argparse.ArgumentParser(description='Локальный сервер «Право & Дело»')
    parser.add_argument('--open', action='store_true', help='открыть сайт в браузере')
    parser.add_argument('--ask-mail', action='store_true', help='запросить пароль приложения')
    args = parser.parse_args()
    password = os.getenv('PRAVO_SMTP_PASSWORD', '')
    if args.ask_mail and not password:
        sender = os.getenv('PRAVO_SMTP_USER') or DEFAULT_SENDER
        print(f'Почтовый ящик для отправки: {sender}')
        password = getpass('Пароль приложения Google (Enter — просмотр без отправки): ').strip()
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8000), Handler)
    except OSError as error:
        if error.errno not in {48, 98, 10048} and getattr(error, 'winerror', None) != 10048:
            raise
        server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    with server:
        server.mail_password = password
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'Сайт: {url}', flush=True)
        if not password:
            print('Режим просмотра. Для отправки перезапустите сервер с параметром --ask-mail.')
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
