FROM python:3.12-slim

WORKDIR /app
COPY index.html app.js styles.css server.py ./
RUN mkdir -p /app/data /app/uploads

ENV PYTHONUNBUFFERED=1
ENV DATA_DIR=/app/data
ENV PORT=10000

EXPOSE 10000
CMD ["python", "server.py"]
