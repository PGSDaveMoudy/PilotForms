#!/bin/bash
# Server setup script for Ubuntu 24.04

set -e

echo "🚀 Setting up PilotForms on Ubuntu 24.04..."

# Update system
apt update && apt upgrade -y

# Install required packages
apt install -y nginx postgresql postgresql-contrib redis-server python3-pip python3-venv nodejs npm certbot python3-certbot-nginx ufw fail2ban postfix dovecot-core dovecot-imapd dovecot-pop3d

# Configure UFW
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

# Configure Fail2ban
cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
systemctl enable fail2ban
systemctl start fail2ban

# Create application user
useradd -m -s /bin/bash pilotforms
mkdir -p /var/www/pilotforms
chown pilotforms:pilotforms /var/www/pilotforms

# Create upload directories
mkdir -p /var/www/pilotforms/uploads
chown pilotforms:pilotforms /var/www/pilotforms/uploads
chmod 755 /var/www/pilotforms/uploads

# Setup PostgreSQL
sudo -u postgres createuser pilotforms
sudo -u postgres createdb pilotforms -O pilotforms
sudo -u postgres psql -c "ALTER USER pilotforms PASSWORD 'your_password';"

# Configure Postfix for SMTP
echo "pilotforms.portwoodglobalsolutions.com" > /etc/mailname
postconf -e "myhostname = portwoodglobalsolutions.com"
postconf -e "mydestination = portwoodglobalsolutions.com, localhost"
postconf -e "myorigin = /etc/mailname"
postconf -e "inet_interfaces = all"
postconf -e "inet_protocols = ipv4"

# Setup Let's Encrypt
certbot --nginx -d www.portwoodglobalsolutions.com --non-interactive --agree-tos --email admin@portwoodglobalsolutions.com

# Setup auto-renewal
echo "0 12 * * * /usr/bin/certbot renew --quiet" | crontab -

# Enable services
systemctl enable nginx
systemctl enable postgresql
systemctl enable redis-server
systemctl enable postfix

echo "✅ Server setup complete!"
echo "Next steps:"
echo "1. Copy your application files to /var/www/pilotforms"
echo "2. Configure your environment variables"
echo "3. Run the application setup scripts"