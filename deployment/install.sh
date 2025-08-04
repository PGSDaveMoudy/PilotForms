#!/bin/bash

# PilotForms Installation Script
# This script automates the deployment of PilotForms on a fresh Ubuntu server

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration variables
DOMAIN="localhost"
EMAIL="admin@example.com"
DB_PASSWORD="pilotforms_password_123!"

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if running as root
check_root() {
    if [[ $EUID -ne 0 ]]; then
        print_error "This script must be run as root (use sudo)"
        exit 1
    fi
}

# Function to update system packages
update_system() {
    print_status "Updating system packages..."
    apt-get update
    apt-get upgrade -y
    print_success "System packages updated"
}

# Function to install Docker
install_docker() {
    print_status "Installing Docker..."
    
    # Remove old Docker installations
    apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true
    
    # Install dependencies
    apt-get install -y \
        ca-certificates \
        curl \
        gnupg \
        lsb-release \
        wget \
        unzip
    
    # Add Docker's official GPG key
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    
    # Add Docker repository
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    # Install Docker Engine
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    # Start and enable Docker
    systemctl start docker
    systemctl enable docker
    
    # Add current user to docker group (if not root)
    if [[ $SUDO_USER ]]; then
        usermod -aG docker $SUDO_USER
        print_warning "Please log out and back in for Docker group changes to take effect"
    fi
    
    print_success "Docker installed successfully"
}

# Function to install Docker Compose (standalone)
install_docker_compose() {
    print_status "Installing Docker Compose..."
    
    # Download latest Docker Compose
    COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep tag_name | cut -d '"' -f 4)
    curl -L "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    
    # Make it executable
    chmod +x /usr/local/bin/docker-compose
    
    # Create symlink for compatibility
    ln -sf /usr/local/bin/docker-compose /usr/bin/docker-compose
    
    print_success "Docker Compose installed successfully"
}

# Function to install PostgreSQL client
install_postgresql_client() {
    print_status "Installing PostgreSQL client..."
    apt-get install -y postgresql-client
    print_success "PostgreSQL client installed"
}

# Function to stop conflicting services
stop_conflicting_services() {
    print_status "Stopping conflicting services..."
    
    # Stop and disable nginx if running
    if systemctl is-active --quiet nginx; then
        systemctl stop nginx
        systemctl disable nginx
        print_warning "System nginx stopped and disabled"
    fi
    
    # Stop and disable apache2 if running
    if systemctl is-active --quiet apache2; then
        systemctl stop apache2
        systemctl disable apache2
        print_warning "Apache2 stopped and disabled"
    fi
    
    print_success "Conflicting services handled"
}

# Function to create application directory
create_app_directory() {
    print_status "Creating application directory..."
    
    if [ -d "/opt/pilotforms" ]; then
        print_warning "Directory /opt/pilotforms already exists, backing up to /opt/pilotforms.backup.$(date +%Y%m%d_%H%M%S)"
        mv /opt/pilotforms "/opt/pilotforms.backup.$(date +%Y%m%d_%H%M%S)"
    fi
    
    mkdir -p /opt/pilotforms
    cd /opt/pilotforms
    
    print_success "Application directory created"
}

# Function to configure environment
configure_environment() {
    print_status "Configuring environment..."
    
    # Prompt for domain if not localhost
    if [ "$DOMAIN" = "localhost" ]; then
        read -p "Enter your domain name (or press Enter for localhost): " user_domain
        if [ ! -z "$user_domain" ]; then
            DOMAIN=$user_domain
        fi
    fi
    
    # Generate secure JWT secret
    JWT_SECRET=$(openssl rand -base64 64 | tr -d "=+/" | cut -c1-64)
    
    # Create .env file
    cat > .env << EOF
# PilotForms Production Environment Configuration

# App Configuration
APP_NAME=PilotForms
DOMAIN=${DOMAIN}
API_V1_STR=/api/v1
DEBUG=false
ENVIRONMENT=production

# Database Configuration
DATABASE_URL=postgresql://pilotforms:${DB_PASSWORD}@db:5432/pilotforms

# Redis Configuration
REDIS_URL=redis://redis:6379

# JWT Configuration
JWT_SECRET_KEY=${JWT_SECRET}
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS Configuration
BACKEND_CORS_ORIGINS=["http://${DOMAIN}", "https://${DOMAIN}", "http://localhost:3000", "http://localhost:8000"]

# Salesforce Configuration (Optional - configure when needed)
SALESFORCE_CLIENT_ID=
SALESFORCE_CLIENT_SECRET=
SALESFORCE_REDIRECT_URI=http://${DOMAIN}/api/v1/salesforce/callback

# SMTP Configuration
SMTP_HOST=localhost
SMTP_PORT=587
SMTP_USERNAME=forms@${DOMAIN}
SMTP_PASSWORD=
SMTP_USE_TLS=true
SMTP_FROM_EMAIL=forms@${DOMAIN}
DEFAULT_FROM_EMAIL=forms@${DOMAIN}

# File Upload Configuration
MAX_FILE_SIZE_MB=10
UPLOAD_PATH=/var/www/pilotforms/uploads
ALLOWED_FILE_TYPES=["jpg", "jpeg", "png", "pdf", "doc", "docx", "txt"]

# Security Configuration
RATE_LIMIT_PER_MINUTE=60
CAPTCHA_SECRET_KEY=

# Database credentials for Docker
POSTGRES_DB=pilotforms
POSTGRES_USER=pilotforms
POSTGRES_PASSWORD=${DB_PASSWORD}

# Redis Configuration
REDIS_PASSWORD=
EOF
    
    print_success "Environment configured"
}

# Function to create docker-compose.yml
create_docker_compose() {
    print_status "Creating Docker Compose configuration..."
    
    cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  # PostgreSQL Database
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-pilotforms}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-pilotforms_password_123!}
      POSTGRES_DB: ${POSTGRES_DB:-pilotforms}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./deployment/init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-pilotforms}"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    restart: unless-stopped
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3

  # FastAPI Backend
  backend:
    build: 
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    env_file:
      - .env
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    volumes:
      - upload_data:/var/www/pilotforms/uploads
      - ./logs:/app/logs
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/api/v1/health/"]
      interval: 30s
      timeout: 10s
      retries: 3

  # React Frontend (Production build)
  frontend:
    build: 
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:80"
    environment:
      - REACT_APP_API_URL=http://localhost:8000
      - REACT_APP_DOMAIN=${DOMAIN:-localhost}
    depends_on:
      backend:
        condition: service_healthy
    restart: unless-stopped

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./deployment/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./logs/nginx:/var/log/nginx
      - upload_data:/var/www/pilotforms/uploads:ro
    depends_on:
      - backend
      - frontend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
  upload_data:
EOF
    
    print_success "Docker Compose configuration created"
}

# Function to extract application files
extract_application() {
    print_status "Extracting application files..."
    
    # This function would normally extract from a tar.gz file
    # For now, we'll create placeholder directories
    mkdir -p backend frontend deployment logs
    
    print_warning "Application files need to be extracted manually from pilotforms.tar.gz"
    print_warning "Run: tar -xzf pilotforms.tar.gz -C /opt/pilotforms/"
    
    print_success "Application structure created"
}

# Function to set permissions
set_permissions() {
    print_status "Setting file permissions..."
    
    # Create logs directory
    mkdir -p logs/nginx
    
    # Create upload directory
    mkdir -p /var/www/pilotforms/uploads
    
    # Set ownership and permissions
    chown -R 1000:1000 /var/www/pilotforms/uploads
    chmod -R 755 /var/www/pilotforms/uploads
    
    # Set permissions for logs
    chmod -R 755 logs
    
    print_success "File permissions set"
}

# Function to start application
start_application() {
    print_status "Starting PilotForms application..."
    
    # Build and start containers
    docker-compose up -d --build
    
    # Wait for services to be healthy
    print_status "Waiting for services to start..."
    sleep 30
    
    # Check service status
    docker-compose ps
    
    print_success "PilotForms application started"
}

# Function to display completion message
display_completion() {
    print_success "PilotForms installation completed!"
    echo ""
    echo "=========================================="
    echo "          Installation Summary"
    echo "=========================================="
    echo "Domain: $DOMAIN"
    echo "Application URL: http://$DOMAIN"
    echo "API URL: http://$DOMAIN/api/v1"
    echo "Health Check: http://$DOMAIN/health"
    echo ""
    echo "Services:"
    echo "- Frontend: http://$DOMAIN (Port 80)"
    echo "- Backend API: http://$DOMAIN:8000 (Port 8000)"
    echo "- PostgreSQL: localhost:5432"
    echo "- Redis: localhost:6379"
    echo ""
    echo "Management Commands:"
    echo "- View logs: docker-compose logs -f [service_name]"
    echo "- Stop services: docker-compose down"
    echo "- Start services: docker-compose up -d"
    echo "- Restart services: docker-compose restart"
    echo ""
    echo "Configuration files:"
    echo "- Environment: /opt/pilotforms/.env"
    echo "- Docker Compose: /opt/pilotforms/docker-compose.yml"
    echo "- Nginx Config: /opt/pilotforms/deployment/nginx.conf"
    echo ""
    echo "Next Steps:"
    echo "1. Configure your domain's DNS to point to this server"
    echo "2. Set up SSL certificates (recommended: Let's Encrypt)"
    echo "3. Configure SMTP settings in .env file"
    echo "4. Set up Salesforce OAuth (if needed)"
    echo ""
    print_warning "Remember to change default passwords and secure your installation!"
}

# Main installation function
main() {
    print_status "Starting PilotForms installation..."
    
    check_root
    update_system
    install_docker
    install_docker_compose
    install_postgresql_client
    stop_conflicting_services
    create_app_directory
    configure_environment
    create_docker_compose
    extract_application
    set_permissions
    start_application
    display_completion
}

# Run main function
main "$@"