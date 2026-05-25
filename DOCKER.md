# Docker Deployment Guide for CRUD Testing API

This project is fully containerized using Docker and Docker Compose. Below are the commands to build, run, and test the application inside Docker.

## Prerequisites

Make sure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

---

## 1. Run with Docker Compose (Recommended)

Docker Compose simplifies building and running multi-container applications and maps ports/volumes automatically.

### Start the container:
```bash
docker compose up --build -d
```
* `--build`: Rebuilds the image if there are code/dependency changes.
* `-d`: Runs the container in detached (background) mode.

The application will be running at [http://127.0.0.1:8000](http://127.0.0.1:8000).

### Stop the container:
```bash
docker compose down
```

### View container logs:
```bash
docker compose logs -f
```

---

## 2. Run with Plain Docker CLI

If you prefer to build and run using standard Docker commands:

### Build the Docker image:
```bash
docker build -t fastapi-crud-app .
```

### Run the Docker container:
```bash
docker run -d --name fastapi_crud_app -p 8000:8000 fastapi-crud-app
```

### Stop the Docker container:
```bash
docker stop fastapi_crud_app
docker rm fastapi_crud_app
```

---

## 3. Verify & Test the Application

Once the container is running, you can verify its functionality using the automated test suite in the repository:

### Run the tests locally:
```bash
.\venv\Scripts\python test_api.py
```
This script runs a complete sequence of API calls (GET, POST, PUT, PATCH, DELETE) against the running server and verifies correct behavior.
