FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .

RUN mkdir -p /app/data

EXPOSE 3001

ENV PORT=3001
ENV ENABLE_WARNING_SCHEDULER=true
ENV DB_PATH=data/yellowriver.db

CMD ["sh", "-c", "node initDB.js && node app.js"]
