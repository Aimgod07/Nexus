FROM python:3.13-slim
WORKDIR /srv/nexus
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt && useradd --create-home nexus
COPY backend /srv/nexus/backend
COPY web /srv/nexus/web
RUN mkdir /data && chown nexus:nexus /data
USER nexus
ENV NEXUS_DB=/data/nexus.sqlite3
EXPOSE 8000
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]

