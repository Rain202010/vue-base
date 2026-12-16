# 车辆来访管理前端

本仓库当前包含 Vue 3 + Ant Design Vue 管理端，以及无需登录的 H5 预约入口。需求文档中的 Spring Boot 后端模块不在本仓库中。

## 本地运行

要求 Node.js 20.19+、pnpm 10+。

```bash
pnpm install
pnpm dev:antd
```

- 管理端：`http://localhost:5666/`
- H5 预约：`http://localhost:5666/#/appointment`
- 原生车辆预约页：`http://localhost:5666/h5/vehicle-appointment.html`
- 原生人员预约页：`http://localhost:5666/h5/visitor-appointment.html`
- 前后端接口域名：`https://api.jxc.sxqnrj.com`

## 构建

```bash
pnpm build:antd
```

产物位于 `apps/web-antd/dist`，压缩包为 `apps/web-antd/dist.zip`。

## Docker 部署

```bash
docker build -f scripts/deploy/Dockerfile -t vehicle-admin .
docker run -d --name vehicle-admin \
  -p 8080:8080 \
  -e API_UPSTREAM=https://api.jxc.sxqnrj.com \
  vehicle-admin
```

容器会将 `/admin-api/` 和 `/app-api/` 反向代理到 `API_UPSTREAM`。生产环境必须使用 HTTPS，并将后端地址替换为实际内网服务名。

若后端启用了多租户，需在构建环境设置 `VITE_APP_PUBLIC_TENANT_ID`，或由网关根据域名注入可信租户标识；不要接受用户任意传入租户编号。

## 上线前

请先阅读 [车辆管理系统代码审计与商用清单.md](./车辆管理系统代码审计与商用清单.md)。当前前端可以构建运行，但完整商用还依赖后端事务、权限、反滥用、隐私保护和运维保障。
