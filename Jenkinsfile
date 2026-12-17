pipeline {
    agent any

    environment {
        DOCKER_HUB_USER = 'mohamedashfaq'
        IMAGE_TAG = "v${BUILD_NUMBER}"
    }

    stages {

        stage('Checkout') {
            steps {
                git branch: 'main', url: 'https://github.com/Mohamed-Ashfaq/nexus-wms.git'
            }
        }

        stage('Test') {
            steps {
                bat "cd backend && npm ci && npm test"
            }
        }

        stage('Docker Login') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-creds', usernameVariable: 'USERNAME', passwordVariable: 'PASSWORD')]) {
                    bat "echo %PASSWORD%| docker login -u %USERNAME% --password-stdin"
                }
            }
        }

        stage('Build Images') {
            steps {
                bat "docker build -t %DOCKER_HUB_USER%/nexus-db:%IMAGE_TAG% ./database"
                bat "docker build -t %DOCKER_HUB_USER%/nexus-backend:%IMAGE_TAG% ./backend"
                bat "docker build -t %DOCKER_HUB_USER%/nexus-frontend:%IMAGE_TAG% ./frontend"
            }
        }

        stage('Push to Docker Hub') {
            steps {
                bat "docker push %DOCKER_HUB_USER%/nexus-db:%IMAGE_TAG%"
                bat "docker push %DOCKER_HUB_USER%/nexus-backend:%IMAGE_TAG%"
                bat "docker push %DOCKER_HUB_USER%/nexus-frontend:%IMAGE_TAG%"
            }
        }

        stage('Update K8s Manifests') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'github-creds', usernameVariable: 'USERNAME', passwordVariable: 'PASSWORD')]) {
                    bat """
                        powershell -Command "(Get-Content k8s/db-deployment.yaml) -replace '(image:\\s*)%DOCKER_HUB_USER%/nexus-db:.*', '\$1%DOCKER_HUB_USER%/nexus-db:%IMAGE_TAG%' | Set-Content k8s/db-deployment.yaml"
                        powershell -Command "(Get-Content k8s/backend-deployment.yaml) -replace '(image:\\s*)%DOCKER_HUB_USER%/nexus-backend:.*', '\$1%DOCKER_HUB_USER%/nexus-backend:%IMAGE_TAG%' | Set-Content k8s/backend-deployment.yaml"
                        powershell -Command "(Get-Content k8s/frontend-deployment.yaml) -replace '(image:\\s*)%DOCKER_HUB_USER%/nexus-frontend:.*', '\$1%DOCKER_HUB_USER%/nexus-frontend:%IMAGE_TAG%' | Set-Content k8s/frontend-deployment.yaml"
                        git config user.email "jenkins@nexus.com"
                        git config user.name "Jenkins"
                        git add k8s/db-deployment.yaml k8s/backend-deployment.yaml k8s/frontend-deployment.yaml
                        git commit -m "ci: update image tags to %IMAGE_TAG% [skip ci]"
                        git push https://%USERNAME%:%PASSWORD%@github.com/Mohamed-Ashfaq/nexus-wms.git main
                    """
                }
            }
        }
    }

    post {
        always {
            bat "docker logout"
        }
        success {
            echo 'Pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed!'
        }
    }
}
