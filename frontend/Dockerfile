# Simple frontend placeholder for production
FROM nginx:alpine

# Create a simple index page
RUN echo '<!DOCTYPE html><html><head><title>PilotForms</title></head><body><h1>PilotForms</h1><p>Application is starting...</p><script>setTimeout(() => window.location.reload(), 5000);</script></body></html>' > /usr/share/nginx/html/index.html

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]