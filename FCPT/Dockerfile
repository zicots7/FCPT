FROM maven:3-eclipse-temurin-21-alpine AS build

WORKDIR /home/app/FCPT

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY . .
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine AS deploy

WORKDIR /home/app/FCPT/build
COPY --from=build /home/app/FCPT/target/*.jar FCPT.jar

EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=70.0 -XX:InitialRAMPercentage=40.0 -XX:MaxMetaspaceSize=192m"

CMD ["sh", "-c", "exec java $JAVA_TOOL_OPTIONS -jar FCPT.jar"]