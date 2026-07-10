FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN if [ -f package.json ]; then npm install; fi

COPY . .

CMD ["node", "extract-and-post-deepseek-v4.cjs"]
