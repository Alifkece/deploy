Cara pakai:
1. Upload semua file ini ke 1 project baru di Netlify.
2. Di Netlify UI, buat environment variables:
   - NETLIFY_TOKEN
   - TELEGRAM_BOT_TOKEN
   - TELEGRAM_CHAT_ID
3. Jangan taruh token lagi di index.html.
4. Deploy project ini ke Netlify.
5. Setelah live, buka situsnya lalu coba upload file/folder.

Struktur:
- index.html
- netlify/functions/deploy.js
- netlify.toml
