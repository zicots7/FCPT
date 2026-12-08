FROM maven:3-eclipse-temurin-21-alpine AS build

WORKDIR /home/app/Resolvey

COPY pom.xml .

RUN mvn dependency:go-offline -B

COPY src ./src

RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine AS deploy

WORKDIR /home/app/Resolvey/build

COPY --from=build /home/app/Resolvey/target/*.jar Resolvey.jar


EXPOSE 8082


CMD ["java","-jar","Resolvey.jar"]
