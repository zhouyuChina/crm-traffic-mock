# CRM Traffic Mock

CRM 话务 Mock 服务 —— 模拟 PBX/VoIP 平台接口，供 CRM 后端在开发和测试阶段使用，无需连接真实平台。

## 系统架构

```
Chrome 插件  →  CRM Backend (NestJS:9000)  →  crm-traffic-mock (NestJS:3001)
                                                ↑ 开发环境替代真实 PBX
```

CRM 后端仅需将 PBX 的 base URL 指向本服务即可完成切换，零代码侵入。

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式启动
npm run start:dev

# 生产模式
npm run build && npm run start:prod
```

启动后访问：
- PBX Mock 接口：`http://localhost:3001/modules/`
- 管理接口：`http://localhost:3001/mock/`·

## 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | `3001` | 服务端口 |
| `MOCK_SCENARIO` | `idle` | 启动时的默认场景 |
| `RESPONSE_DELAY` | `0` | 模拟网络延迟（毫秒） |
| `LOG_REQUESTS` | `true` | 是否记录请求日志 |
| `CORS_ORIGIN` | `*` | CORS 允许的来源 |

也可以创建 `.env` 文件进行配置。

## 模拟接口

### PBX 接口（/modules/）

| 接口 | 路径 | 说明 |
|------|------|------|
| 坐席状态 | `GET /modules/get_peer_status.php` | 查询所有坐席在线状态 |
| 当前来电 | `GET /modules/cc_monitor/get_curcall_in.php` | 查询当前入站通话 |
| 当前去电 | `GET /modules/cc_monitor/get_curcall_out.php` | 查询当前出站通话 |
| 通话控制 | `GET /modules/cont_controler.php?action=dial` | 发起呼叫、挂断等 |

所有接口返回 `text/html; charset=utf-8`，响应格式与真实 PBX 平台完全一致。

### 管理接口（/mock/）

| 接口 | 路径 | 说明 |
|------|------|------|
| 服务状态 | `GET /mock/status` | 查看当前场景、运行状态 |
| 切换场景 | `POST /mock/scenario` | 动态切换模拟场景 |
| 请求日志 | `GET /mock/logs?limit=50` | 查看最近的请求记录 |

**切换场景示例：**

```bash
curl -X POST http://localhost:3001/mock/scenario \
  -H "Content-Type: application/json" \
  -d '{"name": "incoming-call"}'
```

## 场景管理

场景配置文件位于 `mock-data/scenarios/` 目录：

| 场景 | 文件 | 说明 |
|------|------|------|
| 空闲 | `idle.json` | 所有坐席待机，无通话 |
| 来电 | `incoming-call.json` | 模拟一通来电：振铃 → 接通 → 通话 → 挂断 |

### 场景配置结构

```json
{
  "name": "incoming-call",
  "description": "来电场景：模拟一通来电",
  "duration": 30,
  "loop": true,
  "peers": [
    { "extension": "1001", "name": "張三", "status": "idle" }
  ],
  "timeline": [
    { "at": 0, "peers": { "1001": "idle" }, "curcall_in": null },
    { "at": 3, "peers": { "1001": "ringing" }, "curcall_in": { "extension": "1001", "calledNumber": "0912345678", "duration": "00:00:00", "status": "振鈴" } },
    { "at": 6, "peers": { "1001": "in_call" }, "curcall_in": { "extension": "1001", "calledNumber": "0912345678", "duration": "00:00:03", "status": "通話中" } },
    { "at": 25, "peers": { "1001": "idle" }, "curcall_in": null }
  ]
}
```

- `duration`：场景总时长（秒）
- `loop`：是否循环播放
- `timeline`：按时间轴定义各节点的状态变化

## 项目结构

```
crm-traffic-mock/
├── src/
│   ├── main.ts                          # 入口
│   ├── app.module.ts                    # 根模块
│   ├── config/configuration.ts          # 环境配置
│   ├── common/
│   │   ├── middleware/logger.middleware.ts
│   │   └── types.ts
│   └── modules/
│       ├── pbx/                         # PBX 接口模拟
│       │   ├── pbx.controller.ts
│       │   ├── pbx.service.ts
│       │   ├── scenario.service.ts
│       │   └── templates/               # HTML 响应模板
│       └── mock-admin/                  # 管理接口
│           ├── mock-admin.controller.ts
│           └── mock-admin.service.ts
├── mock-data/scenarios/                 # 场景配置
├── package.json
├── tsconfig.json
└── nest-cli.json
```

## 开发

```bash
# 运行测试
npm test

# 监听模式测试
npm run test:watch

# 测试覆盖率
npm run test:cov

# 代码格式化
npm run format

# Lint
npm run lint
```

## 与 CRM Backend 联调

1. 启动 Mock 服务：`npm run start:dev`
2. 将 CRM Backend 的 PBX base URL 改为 `http://localhost:3001`
3. 正常使用 Chrome 插件，请求会自动路由到 Mock 服务
4. 通过 `/mock/scenario` 切换不同场景来测试各种业务流程
