# Static demo image — serves the self-contained index.html only.
# No backend, no accounts, no user data.
FROM nginx:1.31-alpine
COPY index.html /usr/share/nginx/html/index.html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
