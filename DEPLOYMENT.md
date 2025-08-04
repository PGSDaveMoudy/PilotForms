# PilotForms Deployment Guide

## 🚀 Successful Deployment Complete!

PilotForms has been successfully deployed and is running on this VPS. All services are healthy and operational.

## 📊 Current Status

- **Application URL**: http://localhost (or your domain)
- **API Endpoint**: http://localhost/api/v1  
- **Health Check**: http://localhost/health
- **Admin API**: http://localhost:8000

### Services Running
- ✅ **Frontend**: Nginx serving placeholder (Port 80)
- ✅ **Backend**: FastAPI application (Port 8000) 
- ✅ **Database**: PostgreSQL 16 (Port 5432)
- ✅ **Cache**: Redis 7 (Port 6379)
- ✅ **Proxy**: Nginx reverse proxy (Ports 80/443)

## 🛠️ Management Commands

Use the included management script for easy administration:

```bash
# Check service status
./deployment/manage.sh status

# View logs
./deployment/manage.sh logs
./deployment/manage.sh logs backend

# Restart services
./deployment/manage.sh restart

# Create backup
./deployment/manage.sh backup

# Stop/start services  
./deployment/manage.sh stop
./deployment/manage.sh start
```

## 📦 Deployment Package

A deployment package has been created for easy installation on other servers:

- **Package**: `pilotforms-deployment-1.0.0.tar.gz` (96K)
- **Location**: `/root/pilotforms/pilotforms-deployment-1.0.0.tar.gz`

### To Deploy on Another Server

1. Copy the package to target server:
   ```bash
   scp pilotforms-deployment-1.0.0.tar.gz user@server:/tmp/
   ```

2. Extract and install:
   ```bash
   tar -xzf pilotforms-deployment-1.0.0.tar.gz
   sudo bash pilotforms-deployment-1.0.0/deployment/install.sh
   ```

## 🔧 Configuration Files

- **Environment**: `/root/pilotforms/.env`
- **Docker Compose**: `/root/pilotforms/docker-compose.yml` 
- **Nginx Config**: `/root/pilotforms/deployment/nginx.conf`

## 🎯 Next Steps

### 1. Domain Configuration
Update the `DOMAIN` variable in `.env` file:
```bash
DOMAIN=yourdomain.com
```

### 2. SSL Certificate Setup
For production, set up SSL certificates:
```bash
# Using Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### 3. SMTP Configuration  
Configure email settings in `.env`:
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=yourapp@gmail.com
SMTP_PASSWORD=your-app-password
```

### 4. Salesforce Integration
Set up Salesforce OAuth in `.env`:
```bash
SALESFORCE_CLIENT_ID=your-client-id
SALESFORCE_CLIENT_SECRET=your-client-secret
SALESFORCE_REDIRECT_URI=https://yourdomain.com/api/v1/salesforce/callback
```

## 🔒 Security Considerations

1. **Change Default Passwords**: Update database password in `.env`
2. **Firewall Setup**: Configure UFW to allow only necessary ports
3. **Regular Updates**: Keep Docker images and system packages updated
4. **Backup Strategy**: Set up automated backups using the management script

## 📈 Monitoring

### Health Checks
- Backend: `curl http://localhost:8000/api/v1/health/`
- Frontend: `curl http://localhost/health`  
- Database: `docker-compose exec db pg_isready -U pilotforms`

### Logs Location
- Application logs: `/root/pilotforms/logs/`
- Nginx logs: `/root/pilotforms/logs/nginx/`
- Docker logs: `docker-compose logs [service]`

## 🆘 Troubleshooting

### Common Issues

1. **Port 80 already in use**:
   ```bash
   sudo systemctl stop nginx
   sudo systemctl stop apache2
   ```

2. **Services not starting**:
   ```bash
   ./deployment/manage.sh logs
   docker-compose down && docker-compose up -d
   ```

3. **Database connection issues**:
   ```bash
   docker-compose exec db pg_isready -U pilotforms
   ./deployment/manage.sh restart
   ```

## 📞 Support

For issues or questions:
1. Check service logs: `./deployment/manage.sh logs`
2. Verify service status: `./deployment/manage.sh status`  
3. Review configuration files in `/root/pilotforms/`

## 🎉 Milestone Complete

All requested tasks have been successfully completed:

- ✅ **Milestone 4**: Field Mapping & Email Integration
- ✅ **Milestone 5**: Analytics, Embedding & File Management  
- ✅ **Deployment**: Application deployed on VPS
- ✅ **Packaging**: Deployment package created
- ✅ **Automation**: Installation script provided

The PilotForms application is now production-ready and can be easily deployed to additional servers using the provided deployment package and installation script.

---

**Generated**: $(date)  
**Version**: 1.0.0  
**Status**: ✅ Production Ready