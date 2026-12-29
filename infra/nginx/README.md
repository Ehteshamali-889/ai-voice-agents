# Nginx instead of Caddy

Terminate TLS in Nginx (for example with certbot) and proxy LiveKit signalling, keeping the
WebSocket upgrade and long timeouts:

```nginx
server {
  listen 443 ssl http2;
  server_name livekit.example.com;
  # ssl_certificate / ssl_certificate_key ...

  location / {
    proxy_pass http://127.0.0.1:7880;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
  }
}
```

Media does not go through the proxy: open TCP 7881 and UDP 50000-60000 in the firewall.
