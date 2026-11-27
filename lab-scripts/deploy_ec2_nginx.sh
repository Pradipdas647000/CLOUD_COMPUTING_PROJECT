#!/usr/bin/env bash
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Please run with sudo: sudo ./lab-scripts/deploy_ec2_nginx.sh"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "=== Installing Nginx ==="
apt-get update -y
apt-get install -y nginx

echo "=== Deploying Simulator to /var/www/html ==="
rm -rf /var/www/html/*
cp "$PROJECT_DIR/index.html" /var/www/html/
cp "$PROJECT_DIR/styles.css" /var/www/html/
cp -r "$PROJECT_DIR/js" /var/www/html/

systemctl enable nginx
systemctl restart nginx

echo "Deployment complete! Visit http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 || echo 'YOUR_EC2_PUBLIC_IP')"
