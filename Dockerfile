FROM node:24-bookworm-slim AS ui
WORKDIR /project/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:21-jdk AS build
WORKDIR /project/backend
COPY backend/ ./
COPY --from=ui /project/frontend/dist /project/frontend/dist
RUN chmod +x gradlew && ./gradlew --no-daemon test bootJar

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /project/backend/build/libs/mealroute.jar /app/mealroute.jar
ENV SERVER_ADDRESS=0.0.0.0
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/mealroute.jar"]
