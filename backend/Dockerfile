# --- build ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# --- run ---
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 1001 --create-home fieldflow \
    && mkdir -p /app/var/evidencias \
    && chown -R fieldflow:fieldflow /app
COPY --from=build --chown=fieldflow:fieldflow /app/target/*.jar app.jar
USER fieldflow
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
