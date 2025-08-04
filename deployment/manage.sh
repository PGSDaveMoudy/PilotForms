#!/bin/bash

# PilotForms Management Script
# Provides easy management commands for PilotForms

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# Function to show usage
show_usage() {
    echo "PilotForms Management Script"
    echo ""
    echo "Usage: $0 {start|stop|restart|status|logs|update|backup|restore|clean}"
    echo ""
    echo "Commands:"
    echo "  start     - Start all services"
    echo "  stop      - Stop all services"
    echo "  restart   - Restart all services"
    echo "  status    - Show service status"
    echo "  logs      - Show logs (use 'logs [service]' for specific service)"
    echo "  update    - Update and restart services"
    echo "  backup    - Create backup of data"
    echo "  restore   - Restore from backup"
    echo "  clean     - Clean up unused Docker resources"
    echo ""
    echo "Examples:"
    echo "  $0 start"
    echo "  $0 logs backend"
    echo "  $0 backup"
}

# Function to check if in correct directory
check_directory() {
    if [[ ! -f "docker-compose.yml" ]]; then
        print_error "docker-compose.yml not found. Please run this script from the PilotForms directory."
        exit 1
    fi
}

# Function to start services
start_services() {
    print_status "Starting PilotForms services..."
    docker-compose up -d
    print_success "Services started"
    show_status
}

# Function to stop services
stop_services() {
    print_status "Stopping PilotForms services..."
    docker-compose down
    print_success "Services stopped"
}

# Function to restart services
restart_services() {
    print_status "Restarting PilotForms services..."
    docker-compose restart
    print_success "Services restarted"
    show_status
}

# Function to show status
show_status() {
    print_status "Service status:"
    docker-compose ps
    echo ""
    print_status "Service health checks:"
    docker-compose exec -T backend curl -f http://localhost:8000/api/v1/health/ 2>/dev/null && print_success "Backend: Healthy" || print_error "Backend: Unhealthy"
    curl -f http://localhost/health 2>/dev/null && print_success "Nginx: Healthy" || print_error "Nginx: Unhealthy"
}

# Function to show logs
show_logs() {
    local service=$1
    if [[ -z "$service" ]]; then
        print_status "Showing logs for all services..."
        docker-compose logs -f
    else
        print_status "Showing logs for $service..."
        docker-compose logs -f "$service"
    fi
}

# Function to update services
update_services() {
    print_status "Updating PilotForms services..."
    docker-compose pull
    docker-compose build --no-cache
    docker-compose up -d
    print_success "Services updated"
    show_status
}

# Function to create backup
create_backup() {
    local backup_date=$(date +%Y%m%d_%H%M%S)
    local backup_dir="/opt/pilotforms_backups"
    local backup_file="pilotforms_backup_${backup_date}.tar.gz"
    
    print_status "Creating backup..."
    
    # Create backup directory
    mkdir -p "$backup_dir"
    
    # Create temporary backup directory
    local temp_dir="/tmp/pilotforms_backup_${backup_date}"
    mkdir -p "$temp_dir"
    
    # Backup database
    print_status "Backing up database..."
    docker-compose exec -T db pg_dump -U pilotforms pilotforms > "$temp_dir/database.sql"
    
    # Backup volumes
    print_status "Backing up volumes..."
    docker run --rm -v pilotforms_postgres_data:/source -v "$temp_dir":/backup alpine tar czf /backup/postgres_data.tar.gz -C /source .
    docker run --rm -v pilotforms_redis_data:/source -v "$temp_dir":/backup alpine tar czf /backup/redis_data.tar.gz -C /source .
    docker run --rm -v pilotforms_upload_data:/source -v "$temp_dir":/backup alpine tar czf /backup/upload_data.tar.gz -C /source .
    
    # Backup configuration
    print_status "Backing up configuration..."
    cp .env "$temp_dir/" 2>/dev/null || true
    cp docker-compose.yml "$temp_dir/"
    
    # Create final backup archive
    tar -czf "$backup_dir/$backup_file" -C /tmp "pilotforms_backup_${backup_date}"
    
    # Clean up temporary files
    rm -rf "$temp_dir"
    
    print_success "Backup created: $backup_dir/$backup_file"
}

# Function to restore from backup
restore_backup() {
    local backup_file=$1
    
    if [[ -z "$backup_file" ]]; then
        print_error "Please specify backup file to restore from"
        echo "Usage: $0 restore /path/to/backup.tar.gz"
        exit 1
    fi
    
    if [[ ! -f "$backup_file" ]]; then
        print_error "Backup file not found: $backup_file"
        exit 1
    fi
    
    print_warning "This will restore data and may overwrite current data!"
    read -p "Are you sure you want to continue? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_status "Restore cancelled"
        exit 0
    fi
    
    print_status "Restoring from backup: $backup_file"
    
    # Stop services
    docker-compose down
    
    # Extract backup
    local temp_dir="/tmp/restore_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$temp_dir"
    tar -xzf "$backup_file" -C "$temp_dir" --strip-components=1
    
    # Restore volumes
    print_status "Restoring volumes..."
    docker run --rm -v pilotforms_postgres_data:/target -v "$temp_dir":/backup alpine sh -c "rm -rf /target/* && tar xzf /backup/postgres_data.tar.gz -C /target"
    docker run --rm -v pilotforms_redis_data:/target -v "$temp_dir":/backup alpine sh -c "rm -rf /target/* && tar xzf /backup/redis_data.tar.gz -C /target"
    docker run --rm -v pilotforms_upload_data:/target -v "$temp_dir":/backup alpine sh -c "rm -rf /target/* && tar xzf /backup/upload_data.tar.gz -C /target"
    
    # Restore configuration if available
    if [[ -f "$temp_dir/.env" ]]; then
        cp "$temp_dir/.env" .env
        print_status "Environment configuration restored"
    fi
    
    # Clean up
    rm -rf "$temp_dir"
    
    # Start services
    docker-compose up -d
    
    print_success "Restore completed"
    show_status
}

# Function to clean up Docker resources
clean_resources() {
    print_status "Cleaning up unused Docker resources..."
    
    # Remove unused containers
    docker container prune -f
    
    # Remove unused images
    docker image prune -f
    
    # Remove unused networks
    docker network prune -f
    
    # Remove unused volumes (be careful with this)
    read -p "Remove unused volumes? This may delete data! (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker volume prune -f
    fi
    
    print_success "Cleanup completed"
}

# Main function
main() {
    check_directory
    
    case "${1:-}" in
        start)
            start_services
            ;;
        stop)
            stop_services
            ;;
        restart)
            restart_services
            ;;
        status)
            show_status
            ;;
        logs)
            show_logs "$2"
            ;;
        update)
            update_services
            ;;
        backup)
            create_backup
            ;;
        restore)
            restore_backup "$2"
            ;;
        clean)
            clean_resources
            ;;
        *)
            show_usage
            exit 1
            ;;
    esac
}

# Run main function
main "$@"