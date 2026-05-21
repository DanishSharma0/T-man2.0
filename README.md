# T‑MAN MERN Project

## 📖 Overview
This is a full‑stack **MERN** (MongoDB, Express, React, Node) project for managing tasks, projects and teams. The backend provides a REST API with Socket.io notifications, while the frontend is a modern Vite‑powered React app.

---

## 🏗️ Architecture
```mermaid
flowchart LR
    subgraph Frontend[React (Vite) + Nginx]
        FE[React App] -->|HTTP| NGINX[nginx]
    end
    subgraph Backend[Node.js + Express]
        BE[Express API] -->|WebSocket| IO[Socket.io]
        BE -->|MongoDB| DB[(MongoDB)]
    end
    NGINX -->|Proxy /api| BE
    FE -.->|API Calls| BE
    style Frontend fill:#1f2937,color:#f9fafb
    style Backend fill:#111827,color:#f9fafb
```

- **Backend** runs on port **5000** and is built into a Docker image.
- **Frontend** is built with Vite, the static files are served by **nginx** on port **80**.
- The two containers communicate via an internal Docker network (`tman_net`).
- Environment variable `VITE_API_BASE` tells the frontend where the backend lives (e.g., `http://backend:5000` inside Docker, `http://localhost:5000` for local dev).

---

## ⚙️ Local Development with Docker
### Prerequisites
- Docker Desktop (or Docker Engine) installed.
- Optional: `docker-compose` (bundled with Docker Desktop).

### Steps
1. **Clone the repository** (if not already).
2. **Create a `.env` file** for the backend (copy from `.env.example`).
   ```bash
   cp server/.env.example server/.env
   # edit server/.env if you need a custom MongoDB URI, JWT secret, etc.
   ```
3. **Build and start containers**
   ```bash
   docker-compose up --build -d   # -d runs in background
   ```
4. **Verify**
   - Backend logs: `docker logs tman_backend`
   - Open a browser at `http://localhost` → the React UI should load.
   - Use the demo credentials:
     ```
     Email: demo@tman.com
     Password: password123
     ```
5. **Stop the stack**
   ```bash
   docker-compose down
   ```

---

## 🐳 Docker Commands Reference
| Command | Description |
|---|---|
| `docker-compose up --build` | Build images and start containers (foreground). |
| `docker-compose up -d --build` | Same as above but detached. |
| `docker-compose down` | Stop and remove containers, networks, and volumes. |
| `docker logs <container>` | View logs of a specific container (e.g., `tman_backend`). |
| `docker ps` | List running containers. |

---

## 🚀 Deploy Backend to Render
1. **Create a Render account** and a new **Web Service**.
2. **Connect your GitHub repository** containing this project.
3. In the service settings:
   - **Environment**: Docker
   - **Dockerfile path**: `./server/Dockerfile`
   - **Build Command**: leave blank (Dockerfile builds image).
   - **Start Command**: `node server.js`
   - **Port**: `5000`
4. **Add environment variables** (found in `server/.env.example`):
   - `MONGO_URI` – URL of a hosted MongoDB (e.g., MongoDB Atlas). Replace the placeholder with your actual URI.
   - `JWT_SECRET` – a strong secret string.
   - `PORT` – `5000`
5. **Deploy** – Render will build the Docker image and expose a public URL like:
   ```
   https://t-man-backend.onrender.com
   ```
6. **Update the frontend** (if you ever decide to host it elsewhere) to point to this URL by setting the `VITE_API_BASE` variable accordingly.

---

## 📂 Repository Structure
```
T-MAN/
├─ server/               # Express backend
│   ├─ src/              # Source code (routes, models, etc.)
│   ├─ Dockerfile        # Backend Docker image
│   ├─ .dockerignore
│   └─ .env.example
├─ client/               # React Vite frontend
│   ├─ src/              # React source
│   ├─ Dockerfile        # Frontend Docker image (builder + nginx)
│   └─ nginx.conf        # Nginx config for SPA routing
├─ docker-compose.yml    # Orchestrates backend + frontend containers
├─ render.yaml           # Render deployment config (backend only)
└─ README.md             # This file
```

---

## 🎨 Design & UI
The UI uses a clean, dark‑mode‑friendly palette with smooth hover effects, subtle shadows and responsive layout – built with **Inter** from Google Fonts and custom CSS variables for colors.

---

## ✅ Checklist
- [x] Dockerfile for backend ✅
- [x] Dockerfile for frontend ✅
- [x] `docker‑compose.yml` to run both containers ✅
- [x] Render configuration (`render.yaml`) for backend ✅
- [x] Comprehensive README ✅

---

**Happy coding!**
