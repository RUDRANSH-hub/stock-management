# StockSync: Production-Ready Inventory & Order Management System (Flask)

StockSync is a full-stack, containerized Inventory & Order Management System built with a Flask (Python) backend, a React frontend, and a PostgreSQL database. It handles product inventory, customer registration, and multi-item checkouts while enforcing strict transactional safety and business rules.

---

## 🚀 Key Features & Business Rules Implemented

- **Product Management**: Create, update, view, and delete products. Product prices must be positive, and quantities cannot be negative. Enforces **unique product SKU/codes**.
- **Customer Management**: Create, view, and delete customers. Enforces **unique customer emails** with format validation.
- **Order Management & Transaction Safety**:
  - Automatically calculates total invoice pricing on the backend during order creation.
  - Places orders within a database transaction block. If inventory for any item is insufficient, the transaction **rolls back fully**, showing a clear error message.
  - Automatically **reduces available stock** immediately on successful checkout.
  - Deleting/cancelling an order **restores the deducted quantities** back to stock.
- **Interactive Dashboard**:
  - Quick KPI stats: Total Products, Total Customers, Total Orders, and Low Stock count.
  - Critical stock alerts section highlighting products with 5 or fewer items remaining.
  - High-speed navigational quick actions.
- **Rich User Interface**:
  - Sleek dark-themed glassmorphic UI styled with Vanilla CSS.
  - Multi-item checkout interface featuring dynamic product select, quantity adjustments, live stock indicators, and real-time subtotal/grand total calculations.
  - Responsive design optimized for both desktop and mobile screens.

---

## 🛠️ Technology Stack

- **Backend**: Python 3.11, Flask (Web framework), SQLAlchemy ORM (database queries and transaction locks), Pydantic (data validation), Flask-CORS.
- **Frontend**: React, Vite (fast compiler), Lucide React (premium dashboard icons), Vanilla CSS.
- **Database**: PostgreSQL 15.
- **Containerization**: Docker, Docker Compose.

---

## 📁 Repository Structure

```
inventory_system/
├── backend/
│   ├── app/
│   │   ├── config.py           # Configuration settings
│   │   ├── database.py         # SQLAlchemy engine & session maker
│   │   ├── exceptions.py       # Custom APIException definitions
│   │   ├── models.py           # Database schema ORM models
│   │   ├── schemas.py          # Request and response Pydantic models
│   │   ├── crud.py            # Transaction-safe DB operations (with_for_update)
│   │   └── test_main.py        # Pytest unit tests (SQLite override)
│   ├── app.py                  # Flask entrypoint, routes, & context filters
│   ├── Dockerfile              # Lightweight python-slim image build
│   ├── requirements.txt        # Backend dependencies
│   └── .env.example            # Backend local environment template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx   # Stats panels & critical stock alerts
│   │   │   ├── ProductList.jsx # Products CRUD & modals
│   │   │   ├── CustomerList.jsx# Customer registrations
│   │   │   ├── OrderList.jsx   # Past invoices & detail modals
│   │   │   └── OrderCreate.jsx # Dynamic multi-item checkout builder
│   │   ├── App.jsx             # Shell layout & toast notifications
│   │   ├── App.css             # Navigation & layout styles
│   │   ├── index.css           # Global custom theme & design tokens
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Vite config on port 3000
│   ├── Dockerfile              # Multi-stage production Nginx serve
│   └── nginx.conf              # SPA route router & compression configs
├── docker-compose.yml          # Db, backend, and frontend orchestration
├── .env.example                # Root compose environment template
└── README.md
```

---

## 💻 Local Setup Instructions

### Option A: Running with Docker Compose (Recommended)

1. Make sure you have **Docker Desktop** installed and running on your system.
2. In the root directory, copy the environment template:
   ```bash
   cp .env.example .env
   ```
3. Boot up the entire containerized services stack:
   ```bash
   docker-compose up --build
   ```
4. Access the applications:
   - **Frontend App**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:8000](http://localhost:8000)
   - **PostgreSQL Database**: Port `5432`

---

### Option B: Running Manually (Without Docker)

#### 1. Setup Backend
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a local `.env` file from `.env.example` and set your database connection URL (e.g. SQLite for simple test run: `DATABASE_URL=sqlite:///./dev_db.db`).
5. Start the Flask development server:
   ```bash
   python app.py
   ```

#### 2. Setup Frontend
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to [http://localhost:3000](http://localhost:3000).

---

## 🧪 Running Unit Tests

Backend tests override the database to run against an offline, in-memory SQLite database.
1. Navigate to the `backend` folder and activate your virtual environment.
2. Install `pytest` (listed in `requirements.txt`).
3. Run:
   ```bash
   pytest
   ```

---

## ☁️ Production Deployment Guide

### 1. Deploy the Backend API (Flask) & PostgreSQL
You can deploy the backend easily on platforms like **Render**, **Railway**, or **Fly.io**:

#### Deploying on Render (Free Tier):
1. **Database**: Create a new **PostgreSQL Database** service on Render and copy its **Internal Database URL**.
2. **Web Service**: Create a new **Web Service** pointing to your GitHub repository.
3. **Build Settings**:
   - **Root Directory**: `backend`
   - **Runtime**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn --bind 0.0.0.0:$PORT app:app`
4. **Environment Variables**: Add `DATABASE_URL` (paste your Render Postgres URL) and any other variables.
5. Note down the public URL of your deployed backend service (e.g., `https://stocksync-backend.onrender.com`).

---

### 2. Deploy the Frontend (React)
You can deploy the React app to **Vercel** or **Netlify**:

#### Deploying on Vercel:
1. Connect your GitHub repository to Vercel.
2. Select the repository and configure the project details:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Environment Variables**: Add a build-time environment variable named `VITE_API_URL` and set its value to your **deployed backend API URL** (without the trailing slash).
4. Click **Deploy**. Vercel will build your static assets and host them with SSL on a public URL.

---

### 3. Build & Push Backend Docker Image to Docker Hub
To publish your container image for deployment:
1. Log in to your Docker Hub account:
   ```bash
   docker login
   ```
2. Build the production backend image:
   ```bash
   docker build -t <your-dockerhub-username>/stocksync-backend:latest ./backend
   ```
3. Push it to Docker Hub:
   ```bash
   docker push <your-dockerhub-username>/stocksync-backend:latest
   ```
