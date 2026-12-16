FROM node:22-slim AS builder

# --max-old-space-size
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NODE_OPTIONS=--max-old-space-size=8192
ENV TZ=Asia/Shanghai
ENV CI=true

RUN npm i -g corepack

WORKDIR /app

# copy package.json and pnpm-lock.yaml to workspace
COPY . /app

# 安装依赖
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
RUN pnpm run build:antd

RUN echo "Builder Success 🎉"

FROM nginx:stable-alpine AS production

# 复制构建产物
COPY --from=builder /app/apps/web-antd/dist /usr/share/nginx/html

# nginx 官方镜像会在启动时替换模板中的环境变量
COPY --from=builder /app/scripts/deploy/default.conf.template /etc/nginx/templates/default.conf.template

ENV API_UPSTREAM=https://api.jxc.sxqnrj.com

EXPOSE 8080

# 启动 nginx
CMD ["nginx", "-g", "daemon off;"]
