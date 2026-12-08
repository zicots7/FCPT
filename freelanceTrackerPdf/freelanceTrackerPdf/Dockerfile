FROM maven:3-eclipse-temurin-25-alpine AS build

WORKDIR /home/app/freelanceTrackerPdf

COPY pom.xml .

RUN mvn dependency:go-offline -B

COPY src ./src

RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine AS deploy


WORKDIR /home/app/freelanceTrackerPdf/build

COPY --from=build /home/app/freelanceTrackerPdf/target/*.jar FreelanceTrackerPdf.jar


EXPOSE 8080


CMD ["java","-jar","FreelanceTrackerPdf.jar"]
