#!/usr/bin/env bash
# deployment_smoke_test.sh
# Smoke test script for CodeAtlas deployments
# Usage: ./deployment_smoke_test.sh <BASE_URL> <BACKEND_URL>

BASE_URL=${1:-"http://localhost:3000"}
BACKEND_URL=${2:-"http://localhost:8000"}

echo "Running CodeAtlas Deployment Smoke Tests..."
echo "Frontend URL: $BASE_URL"
echo "Backend URL: $BACKEND_URL"

# 1. Frontend Loads
echo -n "Checking frontend... "
FRONTEND_STATUS=$(curl -o /dev/null -s -w "%{http_code}\n" "$BASE_URL")
if [ "$FRONTEND_STATUS" -eq 200 ] || [ "$FRONTEND_STATUS" -eq 308 ]; then
    echo "OK ($FRONTEND_STATUS)"
else
    echo "FAILED ($FRONTEND_STATUS)"
    exit 1
fi

# 2. Backend Liveness
echo -n "Checking backend liveness (/health)... "
LIVENESS_STATUS=$(curl -o /dev/null -s -w "%{http_code}\n" "$BACKEND_URL/health")
if [ "$LIVENESS_STATUS" -eq 200 ]; then
    echo "OK"
else
    echo "FAILED ($LIVENESS_STATUS)"
    exit 1
fi

# 3. Backend Readiness
echo -n "Checking backend readiness (/health/ready)... "
READINESS_STATUS=$(curl -o /dev/null -s -w "%{http_code}\n" "$BACKEND_URL/health/ready")
if [ "$READINESS_STATUS" -eq 200 ]; then
    echo "OK"
else
    echo "FAILED ($READINESS_STATUS). Note: This means a database or dependency is unreachable."
    exit 1
fi

# 4. Auth Endpoint check
echo -n "Checking auth endpoints (/auth/login route exists)... "
# Even without credentials, it should return 400 Bad Request or 422 Unprocessable Entity, not 404 or 500
AUTH_STATUS=$(curl -X POST -o /dev/null -s -w "%{http_code}\n" "$BACKEND_URL/auth/login")
if [ "$AUTH_STATUS" -eq 400 ] || [ "$AUTH_STATUS" -eq 422 ] || [ "$AUTH_STATUS" -eq 401 ]; then
    echo "OK ($AUTH_STATUS)"
else
    echo "FAILED ($AUTH_STATUS)"
    exit 1
fi

echo "✅ All smoke tests passed successfully."
exit 0
