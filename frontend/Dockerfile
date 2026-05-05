FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=/
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM alpine:3.21
WORKDIR /out
COPY --from=build /app/dist .
CMD ["sh", "-c", "cp -r /out/* /dist 2>/dev/null || true; tail -f /dev/null"]
