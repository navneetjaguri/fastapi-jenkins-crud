# Running TaskSphere FastAPI Site with Jenkins

This guide details how to configure a **Jenkins** CI/CD pipeline to build, test, and run your FastAPI CRUD application using Docker. 

A declarative `Jenkinsfile` has been added to the root of your project, automating the build pipeline for both **Linux/Unix** and **Windows** Jenkins build agents.

---

## 🛠️ Prerequisites

Before setting up the pipeline in Jenkins, ensure the following are installed and running on your Jenkins controller or agent:

1. **Jenkins Server**: Installed and running (either as a service or inside a container).
2. **Docker**: Docker Desktop (Windows/macOS) or Docker Engine (Linux) must be installed.
3. **Jenkins Docker Permissions**:
   * **Linux**: The `jenkins` user must be added to the `docker` group:
     ```bash
     sudo usermod -aG docker jenkins
     sudo systemctl restart jenkins
     ```
   * **Windows**: The user running the Jenkins service must have permissions to run Docker commands (usually the administrator or the active logged-in user).

---

## 🔄 How the Pipeline Works

The `Jenkinsfile` executes the following automated stages:

* **Verify Environment**: Runs `docker --version` and `docker info` to verify that the Jenkins agent can successfully contact the Docker daemon.
* **Build Docker Image**: Builds the FastAPI image using the Dockerfile and tags it with the unique Jenkins build number (`fastapi-crud-app:${BUILD_NUMBER}`) and as `latest`.
* **Execute Verification Tests**:
  * Spins up a temporary test container: `fastapi-crud-app-test`.
  * Waits 5 seconds for the Uvicorn server to bind.
  * Runs the verification suite `test_api.py` **inside the container** using `docker exec`. Since it runs inside the container, Jenkins does not need Python or any dependencies installed on the host.
  * **Cleanup**: In the `post` block, the test container is always removed, regardless of whether the tests pass or fail.
* **Deploy Site**:
  * Removes the existing production container (`fastapi-crud-app-prod`).
  * Starts a new container mapped to port `8000` with the restart policy `--restart always` to ensure the application starts automatically if the system reboots.

---

## 🚀 Setup Steps in Jenkins

Follow these steps to create your build job in the Jenkins Dashboard:

### Step 1: Create a New Job
1. Open your Jenkins dashboard and click on **New Item** in the left menu.
2. Enter a name (e.g., `fastapi-crud-pipeline`).
3. Select **Pipeline** and click **OK**.

### Step 2: Configure the Pipeline Source
1. Scroll down to the **Pipeline** section.
2. In the **Definition** dropdown, choose **Pipeline script from SCM**.
3. In the **SCM** dropdown, select **Git**.
4. In the **Repository URL**, enter the URL or local path of your git repository.
5. In **Branches to build**, specify your active branch (e.g., `*/main` or `*/master`).
6. Ensure **Script Path** is set to `Jenkinsfile`.
7. Click **Save**.

### Step 3: Run the Build
1. Click **Build Now** on the left menu.
2. You can track the progress of the stages under the **Stage View**.
3. To view detailed logs, hover over any stage and select **Logs**, or click on the build number and go to **Console Output**.

---

## 💡 Troubleshooting

* **Docker Daemon is Not Running / Permission Denied**
  If you get an error like `docker: command not found` or `Cannot connect to the Docker daemon`:
  * Verify that Docker is running on your machine.
  * If running on Windows, make sure Docker Desktop is started and "Expose daemon on tcp://localhost:2375 without TLS" is turned on if you use tcp connections, or that the Jenkins agent service has sufficient privileges to talk to the Docker named pipe.
  * If running on Linux, restart the Jenkins agent after adding the user to the `docker` group.

* **Changing Ports**
  If port `8000` is already in use by another service on your Jenkins machine, change the `APP_PORT` variable in the `Jenkinsfile` to a free port (e.g., `8080` or `5000`):
  ```groovy
  environment {
      APP_PORT = '8080'
  }
  ```
