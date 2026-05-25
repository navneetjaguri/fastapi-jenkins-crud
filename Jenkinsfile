pipeline {
    agent any

    environment {
        IMAGE_NAME = 'fastapi-crud-app'
        TEST_CONTAINER_NAME = 'fastapi-crud-app-test'
        PROD_CONTAINER_NAME = 'fastapi-crud-app-prod'
        APP_PORT = '8000'
    }

    stages {
        stage('Prepare Workspace') {
            steps {
                script {
                    if (isUnix()) {
                        def hasProject = sh(script: '[ -d /project ]', returnStatus: true) == 0
                        if (hasProject) {
                            echo 'Mount /project detected. Copying source files to workspace...'
                            sh 'cp -r /project/. .'
                        }
                    }
                }
            }
        }

        stage('Verify Environment') {
            steps {
                echo 'Checking Docker installation and status...'
                script {
                    if (isUnix()) {
                        sh 'docker --version'
                        sh 'docker info'
                    } else {
                        bat 'docker --version'
                        bat 'docker info'
                    }
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                echo "Building Docker image ${IMAGE_NAME}:${BUILD_NUMBER}..."
                script {
                    if (isUnix()) {
                        sh "docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} ."
                        sh "docker tag ${IMAGE_NAME}:${BUILD_NUMBER} ${IMAGE_NAME}:latest"
                    } else {
                        bat "docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} ."
                        bat "docker tag ${IMAGE_NAME}:${BUILD_NUMBER} ${IMAGE_NAME}:latest"
                    }
                }
            }
        }

        stage('Execute Verification Tests') {
            steps {
                echo 'Spinning up test container in the background...'
                script {
                    if (isUnix()) {
                        // Remove any left-over test container
                        sh "docker rm -f ${TEST_CONTAINER_NAME} || true"
                        
                        // Run test container
                        sh "docker run -d --name ${TEST_CONTAINER_NAME} -p ${APP_PORT}:${APP_PORT} ${IMAGE_NAME}:${BUILD_NUMBER}"
                        
                        // Wait for Uvicorn to initialize
                        echo 'Waiting 5 seconds for backend to start up...'
                        sh 'sleep 5'
                        
                        // Execute tests inside the container
                        echo 'Running E2E tests...'
                        sh "docker exec ${TEST_CONTAINER_NAME} python test_api.py"
                    } else {
                        // Remove left-over test container on Windows
                        bat "docker rm -f ${TEST_CONTAINER_NAME} 2>nul || exit 0"
                        
                        // Run test container on Windows
                        bat "docker run -d --name ${TEST_CONTAINER_NAME} -p ${APP_PORT}:${APP_PORT} ${IMAGE_NAME}:${BUILD_NUMBER}"
                        
                        // Wait for Uvicorn to initialize
                        echo 'Waiting 5 seconds for backend to start up...'
                        bat 'timeout /t 5 /nobreak >nul'
                        
                        // Execute tests inside the container
                        echo 'Running E2E tests...'
                        bat "docker exec ${TEST_CONTAINER_NAME} python test_api.py"
                    }
                }
            }
            post {
                always {
                    echo 'Cleaning up test container...'
                    script {
                        if (isUnix()) {
                            sh "docker rm -f ${TEST_CONTAINER_NAME} || true"
                        } else {
                            bat "docker rm -f ${TEST_CONTAINER_NAME} 2>nul || exit 0"
                        }
                    }
                }
            }
        }

        stage('Deploy Site') {
            steps {
                echo 'Deploying Docker container to production...'
                script {
                    if (isUnix()) {
                        // Stop and remove existing production container
                        sh "docker rm -f ${PROD_CONTAINER_NAME} || true"
                        
                        // Run container with auto-restart policy
                        sh "docker run -d --name ${PROD_CONTAINER_NAME} --restart always -p ${APP_PORT}:${APP_PORT} ${IMAGE_NAME}:${BUILD_NUMBER}"
                    } else {
                        // Stop and remove existing production container on Windows
                        bat "docker rm -f ${PROD_CONTAINER_NAME} 2>nul || exit 0"
                        
                        // Run container with auto-restart policy
                        bat "docker run -d --name ${PROD_CONTAINER_NAME} --restart always -p ${APP_PORT}:${APP_PORT} ${IMAGE_NAME}:${BUILD_NUMBER}"
                    }
                }
                echo "FastAPI site is now running live on port ${APP_PORT}!"
            }
        }
    }

    post {
        success {
            echo 'Build, Test, and Deploy completed successfully!'
        }
        failure {
            echo 'Build pipeline failed. Please inspect the stage logs above.'
        }
    }
}
