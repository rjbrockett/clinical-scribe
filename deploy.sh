#!/bin/bash
# EC2 deployment script — run after SSH into instance
set -e

echo "=== ClinicalScribe Deployment ==="

# 1. Install dependencies
sudo apt-get update -q
sudo apt-get install -y nodejs npm nginx certbot python3-certbot-nginx

# 2. Install pm2 globally
sudo npm install -g pm2

# 3. Backend setup
cd /var/www/clinical-scribe/backend
npm install --production
npm run build

# 4. Frontend build → nginx root
cd /var/www/clinical-scribe/frontend-app
npm install
npm run build
sudo mkdir -p /var/www/clinical-scribe/dist
sudo cp -r dist/* /var/www/clinical-scribe/dist/

# 5. Nginx config
sudo cp /var/www/clinical-scribe/nginx/clinical-scribe.conf /etc/nginx/sites-available/clinical-scribe
sudo ln -sf /etc/nginx/sites-available/clinical-scribe /etc/nginx/sites-enabled/clinical-scribe
sudo nginx -t && sudo systemctl reload nginx

# 6. SSL (Certbot)
# sudo certbot --nginx -d your-domain.com --non-interactive --agree-tos -m admin@your-domain.com

# 7. Run DB migration
cd /var/www/clinical-scribe/backend
node dist/db/migrate.js

# 8. Start app with pm2
pm2 delete clinical-scribe 2>/dev/null || true
pm2 start dist/index.js --name clinical-scribe --instances 1
pm2 save
pm2 startup

echo "=== Deployment complete ==="
pm2 status
