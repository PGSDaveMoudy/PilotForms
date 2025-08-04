#!/bin/bash
# Create systemd services for PilotForms

# Backend Service
cat > /etc/systemd/system/pilotforms-backend.service << EOF
[Unit]
Description=PilotForms FastAPI Backend
After=network.target postgresql.service

[Service]
Type=simple
User=pilotforms
Group=pilotforms
WorkingDirectory=/var/www/pilotforms/backend
Environment=PATH=/var/www/pilotforms/backend/venv/bin
ExecStart=/var/www/pilotforms/backend/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=3
StandardOutput=journal
StandardError=journal
SyslogIdentifier=pilotforms-backend

[Install]
WantedBy=multi-user.target
EOF

# Frontend Service
cat > /etc/systemd/system/pilotforms-frontend.service << EOF
[Unit]
Description=PilotForms React Frontend
After=network.target

[Service]
Type=simple
User=pilotforms
Group=pilotforms
WorkingDirectory=/var/www/pilotforms/frontend
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=3
StandardOutput=journal
StandardError=journal
SyslogIdentifier=pilotforms-frontend

[Install]
WantedBy=multi-user.target
EOF

# Enable and start services
systemctl daemon-reload
systemctl enable pilotforms-backend.service
systemctl enable pilotforms-frontend.service
systemctl start pilotforms-backend.service
systemctl start pilotforms-frontend.service