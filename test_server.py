"""Локальные проверки файлов без сетевых обращений."""
from html.parser import HTMLParser
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
import re
from threading import Thread
import unittest
from unittest.mock import patch
from server import Handler, SITE, resolve_asset


class HTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = []
        self.controls = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.append(values['id'])
        for key in ('href', 'src'):
            if values.get(key):
                self.links.append(values[key])
        for key in ('aria-controls', 'aria-labelledby', 'aria-describedby', 'data-open'):
            self.controls.extend(values.get(key, '').split())


class SiteTests(unittest.TestCase):
    def test_assets_and_targets(self):
        html = HTML()
        html.feed((SITE / 'index.html').read_text(encoding='utf-8'))
        self.assertEqual(len(html.ids), len(set(html.ids)))
        for key in html.controls:
            self.assertIn(key, html.ids)
        for link in html.links:
            if link.startswith('#'):
                self.assertIn(link[1:], html.ids)
            elif not link.startswith(('https://', 'tel:', 'mailto:')):
                self.assertTrue(resolve_asset('/' + link), link)
        css = (SITE / 'style.css').read_text(encoding='utf-8')
        for link in re.findall(r'url\("(assets/[^"]+)"\)', css):
            self.assertTrue(resolve_asset('/' + link), link)

    def test_local_routes(self):
        for path in ('/', '/dist/index.html', '/assets/themis.webp', '/dist/style.css?v=1'):
            self.assertTrue(resolve_asset(path).is_file())
        for path in ('/.env', '/check.html', '/server.py', '/README.txt', '/api/request', '/dist/../server.py', '/%2E%2E/server.py', '/.git/config'):
            self.assertIsNone(resolve_asset(path))

    def test_mail_endpoint(self):
        with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
            server.mail_password = ''
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            port = server.server_port

            def post(fields, headers=None, path='/api/request'):
                connection = HTTPConnection('127.0.0.1', port, timeout=5)
                try:
                    connection.request('POST', path, json.dumps(fields), headers=headers or {
                        'Origin': f'http://127.0.0.1:{port}',
                        'Content-Type': 'application/json',
                    })
                    response = connection.getresponse()
                    return response.status, json.loads(response.read())
                finally:
                    connection.close()

            fields = {'person': 'Тест', 'phone': '+79991234567', 'subject': '', 'question': 'Вопрос'}
            try:
                with patch.dict('os.environ', {}, clear=True), patch('server.smtplib.SMTP_SSL') as smtp:
                    self.assertEqual(post(fields)[0], 503)
                    server.mail_password = 'test secret'
                    self.assertEqual(post({})[0], 400)
                    self.assertEqual(post(fields, headers={'Origin': 'https://other.example'})[0], 403)
                    self.assertEqual(post(fields, path='/other')[0], 404)
                    smtp.assert_not_called()
                    status, result = post(fields)
                    self.assertEqual(status, 200)
                    self.assertIn('принято', result['message'])
                    self.assertEqual(smtp.call_args.args, ('smtp.gmail.com', 465))
                    client = smtp.return_value
                    client.login.assert_called_once_with('c75146511@gmail.com', 'testsecret')
                    message = client.send_message.call_args.args[0]
                    self.assertEqual(message['From'], 'c75146511@gmail.com')
                    self.assertEqual(message['To'], 'elizaveta.kasumova@yandex.ru')
                    self.assertIn('Вопрос', message.get_content())
                    self.assertNotIn('testsecret', message.as_string())
                    client.close.assert_called_once()
                    client.send_message.side_effect = OSError
                    self.assertEqual(post(fields)[0], 502)
            finally:
                server.shutdown()
                thread.join()


if __name__ == '__main__':
    unittest.main()
