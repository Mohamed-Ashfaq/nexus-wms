FROM postgres:18-alpine
ENV POSTGRES_DB=warehouse
ENV POSTGRES_USER=postgres
COPY init.sql /docker-entrypoint-initdb.d/init.sql
EXPOSE 5432
