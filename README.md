# Nexus WMS — 3-Tier Warehouse Management System

A full-stack **3-Tier Warehouse Management System** built with **React**, **Node.js (Express)**, and **PostgreSQL**, containerized with **Docker**, deployed on **Kubernetes**, and automated with a **Jenkins CI + ArgoCD GitOps** pipeline.

---

## Architecture

```
Browser / Client
       │
       ▼  (Port 80 / NodePort 30000)
┌─────────────────────────────┐
│  Frontend Tier              │  React SPA served by Nginx
│  (nexus-frontend)           │  Proxies /api & /health -> nexus-backend:5000
└──────────────┬──────────────┘
               │  HTTP (ClusterIP :5000)
               ▼
┌─────────────────────────────┐
│  Backend Tier               │  Node.js + Express REST API
│  (nexus-backend)            │  Input validation, error handling, DB /health probe
└──────────────┬──────────────┘
               │  TCP (ClusterIP :5432)
               ▼
┌─────────────────────────────┐
│  Database Tier              │  PostgreSQL 18 (Alpine)
│  (nexus-db)                 │  PersistentVolumeClaim (1Gi) + init.sql seed data
└─────────────────────────────┘
```

### Tech Stack
- **Frontend:** React 18, Nginx (multi-stage Docker build + reverse proxy)
- **Backend:** Node.js 22, Express, `pg` (parameterized queries)
- **Database:** PostgreSQL 18 (`products` table with unique SKU constraint & PVC storage)
- **Containers:** Docker (`backend/Dockerfile`, `frontend/Dockerfile`, `database/Dockerfile`)
- **Orchestration:** Kubernetes (`k8s/` Deployments, Services, PVC, readiness/liveness probes, resource limits)
- **CI/CD & GitOps:** Jenkins (`Jenkinsfile`) + ArgoCD (`argocd/application.yaml`)

---

## Features
- Real-time dashboard metrics (Total Products, Total Stock Units, Low Stock, Out of Stock)
- Search by product name or SKU, and filter by stock status
- Full CRUD modal workflow (Create, Read, Update, Delete) with client + server validation
- Database-backed `/health` readiness check (`200 OK` when connected, `503` when disconnected)
- Persistent PostgreSQL storage in Kubernetes using `PersistentVolumeClaim`

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/:id` | Get a single product (`400` invalid ID, `404` not found) |
| `POST` | `/api/products` | Create a product (`400` validation error, `409` duplicate SKU) |
| `PUT` | `/api/products/:id` | Update a product |
| `DELETE` | `/api/products/:id` | Delete a product (`404` if not found) |
| `GET` | `/health` | Service + PostgreSQL health check |

---

## Local Development

### 1. Database
Create a `warehouse` database and load the initial schema & seed data:
```powershell
psql -U postgres -c "CREATE DATABASE warehouse;"
psql -U postgres -d warehouse -f database/init.sql
```

### 2. Backend
Create `backend/.env` with your PostgreSQL connection settings (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `PORT`), then run:
```powershell
cd backend
npm install
npm run dev
```

### 3. Frontend
```powershell
cd frontend
npm install
npm start
```
Open `http://localhost:3000`. The dev server proxies `/api` requests to `http://localhost:5000`.

---

## Docker

Build and push the three tier images:
```powershell
docker build -t mohamedashfaq/nexus-db:latest ./database
docker build -t mohamedashfaq/nexus-backend:latest ./backend
docker build -t mohamedashfaq/nexus-frontend:latest ./frontend

docker push mohamedashfaq/nexus-db:latest
docker push mohamedashfaq/nexus-backend:latest
docker push mohamedashfaq/nexus-frontend:latest
```

---

## Kubernetes Deployment

### 1. Create the Database Secret (not stored in Git)
```powershell
kubectl create secret generic db-secret `
  --from-literal=db-name=warehouse `
  --from-literal=db-user=postgres `
  --from-literal=db-password="YOUR_STRONG_PASSWORD"
```
*(See `k8s/secrets.yaml.example` for the secret structure.)*

### 2. Apply Manifests
```powershell
kubectl apply -f k8s/db-pvc.yaml
kubectl apply -f k8s/db-deployment.yaml
kubectl apply -f k8s/db-service.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml
```

### 3. Access the App
- **Docker Desktop Kubernetes:** `http://localhost:30000`
- **Minikube:**
  ```powershell
  kubectl port-forward svc/nexus-frontend 8888:80
  ```
  Then open `http://localhost:8888`.

---

## CI/CD & GitOps (Jenkins + ArgoCD)

1. **Jenkins (`Jenkinsfile`):**
   - Checks out `main` from GitHub
   - Logs into Docker Hub using `dockerhub-creds`
   - Builds and pushes versioned images (`v${BUILD_NUMBER}`) for `nexus-db`, `nexus-backend`, and `nexus-frontend`
   - Updates image tags in `k8s/*-deployment.yaml` and commits back to `main` with `[skip ci]`
2. **ArgoCD (`argocd/application.yaml`):**
   - Watches `k8s/` on `main` with `automated` sync, `prune: true`, and `selfHeal: true`
   - Automatically rolls out updated manifests to the cluster:
     ```powershell
     kubectl apply -f argocd/application.yaml
     ```
