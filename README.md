# PilotForms - Modern Drag-and-Drop Form Builder

A modern, self-hosted form builder platform that integrates directly with Salesforce. Built with React + FastAPI and designed with a Notion × Make.com inspired UI.

## 🚀 Quick Start

### Prerequisites
- Ubuntu 24.04 server
- Domain name (easily configurable)
- Salesforce org with API access

### Installation

1. **Clone and setup:**
```bash
git clone <your-repo>
cd pilotforms
cp .env.example .env
# Edit .env with your configuration
```

2. **Run server setup:**
```bash
sudo bash deployment/setup-server.sh
```

3. **Start the application:**
```bash
docker-compose up -d
```

## 🏗️ Architecture

- **Frontend:** React + Tailwind CSS + @dnd-kit
- **Backend:** FastAPI + PostgreSQL + Redis
- **Proxy:** Nginx with Let's Encrypt SSL
- **Email:** Self-hosted Postfix + custom SMTP support
- **Deployment:** Docker + systemd services

## 🎯 Features

### ✅ MVP Milestones Completed
- [x] Project structure and infrastructure setup
- [ ] Salesforce OAuth integration
- [ ] Drag-and-drop form builder
- [ ] Field mapping to Salesforce objects
- [ ] Form submission handling
- [ ] Self-hosted SMTP with OTP
- [ ] External SMTP support
- [ ] Form embedding via iframe

### 🔧 Core Components
- **Form Builder:** Drag-and-drop interface with live preview
- **Salesforce Integration:** OAuth 2.0 + REST API with field mapping
- **Email System:** Self-hosted SMTP + custom provider support
- **Security:** JWT auth, rate limiting, CAPTCHA, CSRF protection
- **File Handling:** Signature pad, file uploads with virus scanning

### 🎨 UI Features
- Notion-inspired clean interface
- Minimal scrolling with sticky action bars
- Tabbed workflows and collapsible sections
- Mobile-responsive design
- Dark mode support
- Custom branding panel

## 📁 Project Structure

```
pilotforms/
├── frontend/          # React application
├── backend/           # FastAPI application
├── deployment/        # Server setup and configuration
├── docs/             # Documentation
├── docker-compose.yml
└── .env.example
```

## 🔐 Security Features

- HTTPS enforced with Let's Encrypt auto-renewal
- JWT-based authentication with refresh tokens
- Rate limiting for API and form submissions
- CAPTCHA and CSRF protection
- UFW firewall + Fail2ban
- Encrypted sensitive data storage

## 🚦 Health Monitoring

- `/health` endpoint for API status
- SMTP connection testing
- Salesforce API connectivity checks
- Database connection monitoring

## 📧 Email Configuration

### Self-hosted SMTP (Default)
- Postfix configuration included
- DKIM, SPF, DMARC setup
- Rate limiting and security

### External SMTP Support
- Gmail, Outlook, custom providers
- Per-form SMTP selection
- Secure credential storage

## 🔄 Deployment

The platform supports easy rebranding by changing the `DOMAIN` variable in `.env`. All references update automatically.

### Production Deployment
1. Configure your domain in `.env`
2. Run `deployment/setup-server.sh`
3. Deploy with `docker-compose up -d`
4. Configure systemd services with `deployment/systemd-services.sh`

## 📊 Monitoring & Analytics

- Form submission success rates
- Email delivery status
- Salesforce integration health
- User activity analytics

## 🤝 Contributing

This is a comprehensive form builder platform. See CLAUDE.md for development progress and next milestones.# PilotForms
# PilotForms
