#!/bin/bash

# PilotForms Packaging Script
# Creates a deployment package for easy installation on other servers

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

# Configuration
PACKAGE_NAME="pilotforms-deployment"
PACKAGE_VERSION="1.0.0"
PACKAGE_DIR="/tmp/${PACKAGE_NAME}-${PACKAGE_VERSION}"
PACKAGE_FILE="${PACKAGE_NAME}-${PACKAGE_VERSION}.tar.gz"

print_status "Creating PilotForms deployment package..."

# Clean up any existing package directory
rm -rf "$PACKAGE_DIR"
rm -f "$PACKAGE_FILE"

# Create package directory structure
mkdir -p "$PACKAGE_DIR"
cd /root/pilotforms

# Copy essential files and directories
print_status "Copying application files..."

# Copy backend
cp -r backend "$PACKAGE_DIR/"

# Copy frontend
cp -r frontend "$PACKAGE_DIR/"

# Copy deployment files
cp -r deployment "$PACKAGE_DIR/"

# Copy configuration files
cp docker-compose.yml "$PACKAGE_DIR/"
cp .env.example "$PACKAGE_DIR/" 2>/dev/null || cp .env "$PACKAGE_DIR/.env.example"

# Copy documentation
cp CLAUDE.md "$PACKAGE_DIR/README.md" 2>/dev/null || echo "# PilotForms

Modern drag-and-drop form builder platform with Salesforce integration.

## Quick Start

1. Run the installation script as root:
   \`\`\`bash
   sudo bash deployment/install.sh
   \`\`\`

2. Access the application at http://your-domain

## Documentation

See README.md for full documentation.
" > "$PACKAGE_DIR/README.md"

# Create version file
echo "${PACKAGE_VERSION}" > "$PACKAGE_DIR/VERSION"

# Create package info
cat > "$PACKAGE_DIR/PACKAGE_INFO" << EOF
Package: ${PACKAGE_NAME}
Version: ${PACKAGE_VERSION}
Description: PilotForms - Modern drag-and-drop form builder with Salesforce integration
Architecture: all
Maintainer: PilotForms Team
Created: $(date)
License: MIT
Requirements: Docker, Docker Compose, Ubuntu 20.04+
EOF

# Remove development files and directories
print_status "Cleaning up development files..."
find "$PACKAGE_DIR" -name "node_modules" -type d -exec rm -rf {} + 2>/dev/null || true
find "$PACKAGE_DIR" -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find "$PACKAGE_DIR" -name "*.pyc" -delete 2>/dev/null || true
find "$PACKAGE_DIR" -name ".git" -type d -exec rm -rf {} + 2>/dev/null || true
find "$PACKAGE_DIR" -name ".gitignore" -delete 2>/dev/null || true
find "$PACKAGE_DIR" -name "package-lock.json" -delete 2>/dev/null || true

# Make scripts executable
chmod +x "$PACKAGE_DIR/deployment/install.sh"
chmod +x "$PACKAGE_DIR/deployment/package.sh"

# Create the tar.gz package
print_status "Creating package archive..."
cd /tmp
tar -czf "$PACKAGE_FILE" "${PACKAGE_NAME}-${PACKAGE_VERSION}"

# Move package to original directory
mv "$PACKAGE_FILE" /root/pilotforms/

# Clean up temporary directory
rm -rf "$PACKAGE_DIR"

# Get package size
PACKAGE_SIZE=$(du -h "/root/pilotforms/$PACKAGE_FILE" | cut -f1)

print_success "Package created successfully!"
echo ""
echo "=========================================="
echo "        Package Information"
echo "=========================================="
echo "Package: $PACKAGE_FILE"
echo "Size: $PACKAGE_SIZE"
echo "Location: /root/pilotforms/$PACKAGE_FILE"
echo ""
echo "To deploy on another server:"
echo "1. Copy $PACKAGE_FILE to the target server"
echo "2. Extract: tar -xzf $PACKAGE_FILE"
echo "3. Run: sudo bash ${PACKAGE_NAME}-${PACKAGE_VERSION}/deployment/install.sh"
echo ""
print_success "Packaging completed!"