FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir anthropic
COPY social.py buffer_drafts.py social-brief.md ./
CMD ["python", "social.py"]
