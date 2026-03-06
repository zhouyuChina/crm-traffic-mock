# CRM Traffic Mock - 技术方案 · 项目排期 · 测试说明

---

## 一、技术方案

### 1.1 项目背景与目标

CRM 后端（`crm-backend`）通过 HTTP 代理的方式与外部 PBX/VoIP 平台通信，用于获取坐席状态、通话记录等数据。真实平台的每次请求都会产生费用，且开发环境下不一定能连接到真实平台。

**本项目目标：** 搭建一个轻量级 HTTP Mock 服务，完整模拟 PBX 平台的接口行为，使 CRM 后端在开发和测试阶段无需连接真实平台即可完成全流程调试。

**核心原则：**

- **接口契约一致** — Mock 的 URL 路径、请求参数、响应格式与真实平台完全一致
- **零侵入切换** — CRM 后端仅需修改 PBX 的 base URL 即可在 Mock 与真实平台间切换
- **场景可控** — 支持配置不同业务场景（正常通话、无通话、异常等）

### 1.2 系统架构

```
┌─────────────────┐     HTTP 轮询      ┌──────────────────────┐
│  Chrome 插件     │ ─────────────────→ │    PBX 真实平台       │
│  (Browser Ext)  │                    │    (付费，生产环境)    │
└────────┬────────┘                    └──────────────────────┘
         │                                       ↑
         │ POST /api/plugin/proxy                │ 切换 base URL
         ↓                                       │
┌─────────────────┐     HTTP 代理       ┌──────────────────────┐
│  CRM Backend    │ ─────────────────→ │  crm-traffic-mock     │
│  (NestJS:9000)  │                    │  (NestJS:3001)         │
└─────────────────┘                    │  开发/测试环境          │
                                       └──────────────────────┘
```

**工作流程：**

1. Chrome 插件发送代理请求到 CRM Backend（`POST /api/plugin/proxy`）
2. CRM Backend 解析请求，向目标 URL 发起 HTTP 请求
3. 开发环境下，目标 URL 指向 `crm-traffic-mock`（而非真实 PBX）
4. Mock 服务根据请求路径和参数，返回预设的模拟数据
5. CRM Backend 处理响应，存入数据库并通过 WebSocket 推送

### 1.3 技术栈

| 组件 | 选型 | 理由 |
|------|------|------|
| 框架 | NestJS + TypeScript | 与 crm-backend 一致，降低维护成本 |
| 数据存储 | 内存 + JSON 配置文件 | Mock 服务不需要持久化，轻量即可 |
| 文档 | Swagger（@nestjs/swagger） | 方便查看和调试所有模拟接口 |

### 1.4 需要模拟的接口清单

以下接口基于 `crm-backend` 源码中 `identifyRecordType()` 方法识别的四种类型：

#### 1.4.1 坐席状态查询 — `get_peer_status`

| 项目 | 说明 |
|------|------|
| 路径 | `GET /modules/get_peer_status.php` |
| 用途 | 查询所有坐席（分机）的在线状态 |
| 轮询频率 | 插件端约 1-3 秒一次 |

**请求示例：**

```
GET /modules/get_peer_status.php?date=1709712000 HTTP/1.1
Host: mock-pbx:3001
Cookie: PHPSESSID=abc123
```

**响应示例（HTML）：**

```html
<font color='green'>綠色-待機</font>,<font color='red'> 紅色-離線</font>,
<font color='purple'> 紫色-振鈴</font>,<font color='blue'> 藍色-通話中</font>,
<font color='grey'> 灰色-斷線</font>&nbsp; <br/>
<table border="1">
<tr><th>分機</th><th>狀態</th><th>姓名</th></tr>
<tr><td>1001</td><td><font color='green'>待機</font></td><td>張三</td></tr>
<tr><td>1002</td><td><font color='blue'>通話中</font></td><td>李四</td></tr>
<tr><td>1003</td><td><font color='red'>離線</font></td><td>王五</td></tr>
</table>
```

#### 1.4.2 当前来电查询 — `get_curcall_in`

| 项目 | 说明 |
|------|------|
| 路径 | `GET /modules/cc_monitor/get_curcall_in.php` |
| 用途 | 查询当前正在进行的来电（入站通话） |
| 轮询频率 | 约 1 秒一次（通话期间高频轮询） |

**响应示例（有通话时）：**

```html
<table border="1">
<tr><th>分機</th><th>被叫號碼</th><th>通話時間</th><th>狀態</th></tr>
<tr><td align="center">1001</td><td align="center">0912345678</td><td align="center">00:01:23</td><td align="center">通話中</td></tr>
</table>
```

**响应示例（无通话时）：**

```html
無任何通話記錄
```

> **重要：** CRM Backend 中 `shouldBroadcastRecord()` 会检测 `無任何通話記錄` 文本来跳过广播。Mock 必须使用相同的繁体中文文本。

#### 1.4.3 当前去电查询 — `get_curcall_out`

| 项目 | 说明 |
|------|------|
| 路径 | `GET /modules/cc_monitor/get_curcall_out.php` |
| 用途 | 查询当前正在进行的去电（出站通话） |
| 轮询频率 | 约 1 秒一次 |

响应格式与 `get_curcall_in` 一致，区别在于数据方向（出站 vs 入站）。

#### 1.4.4 通话控制 — `cont_controler`

| 项目 | 说明 |
|------|------|
| 路径 | `GET /modules/cont_controler.php` |
| 用途 | 发起呼叫、挂断等控制操作 |
| 触发方式 | 用户操作触发，非轮询 |

**请求参数（示例）：**

```
GET /modules/cont_controler.php?action=dial&exten=1001&number=0912345678
```

**响应示例：**

```html
OK
```

### 1.5 场景管理设计

通过 JSON 配置文件定义不同的模拟场景，Mock 服务启动时加载：

```
mock-data/
├── scenarios/
│   ├── idle.json          # 空闲场景：所有坐席待机，无通话
│   ├── incoming-call.json # 来电场景：模拟一通来电的状态变化
│   ├── outgoing-call.json # 去电场景：模拟一通去电的状态变化
│   ├── busy.json          # 忙碌场景：多坐席同时通话
│   └── error.json         # 异常场景：返回错误状态码或超时
```

**场景配置结构示例：**

```json
{
  "name": "incoming-call",
  "description": "模拟一通来电，振铃 → 接通 → 挂断",
  "duration": 30,
  "timeline": [
    { "at": 0,  "peer_status": "ringing", "curcall_in": "ringing" },
    { "at": 3,  "peer_status": "in_call", "curcall_in": "connected" },
    { "at": 25, "peer_status": "in_call", "curcall_in": "connected" },
    { "at": 28, "peer_status": "idle",    "curcall_in": "none" }
  ]
}
```

**场景切换方式：**

- 启动参数：`MOCK_SCENARIO=incoming-call npm run start`
- 运行时 API：`POST /mock/scenario` 动态切换场景

### 1.6 切换机制

CRM Backend 的 Chrome 插件发送到后端的代理请求中包含完整的目标 URL。切换方式有两种：

**方案 A — 插件端配置（推荐）：**

在 Chrome 插件的配置中将 PBX 地址从真实平台改为 Mock 地址：

```
真实：https://pbx.company.com/modules/get_peer_status.php
Mock：http://localhost:3001/modules/get_peer_status.php
```

**方案 B — 后端环境变量：**

在 CRM Backend 中增加 URL 重写逻辑（需改动后端代码，不推荐）。

### 1.7 项目目录结构

```
crm-traffic-mock/
├── src/
│   ├── main.ts                      # 入口文件
│   ├── app.module.ts                # 根模块
│   ├── modules/
│   │   ├── pbx/                     # PBX 接口模拟
│   │   │   ├── pbx.module.ts
│   │   │   ├── pbx.controller.ts    # 路由：/modules/get_peer_status.php 等
│   │   │   ├── pbx.service.ts       # 业务逻辑：场景管理、状态模拟
│   │   │   └── templates/           # HTML 响应模板
│   │   │       ├── peer-status.html
│   │   │       ├── curcall-in.html
│   │   │       └── curcall-out.html
│   │   └── mock-admin/              # Mock 管理接口
│   │       ├── mock-admin.module.ts
│   │       ├── mock-admin.controller.ts  # 场景切换、请求日志查看
│   │       └── mock-admin.service.ts
│   └── common/
│       ├── logger.middleware.ts      # 请求日志记录
│       └── types.ts                  # 类型定义
├── mock-data/
│   └── scenarios/                   # 场景配置文件
├── test/                            # 测试文件
├── package.json
├── tsconfig.json
├── nest-cli.json
└── .env                             # 环境配置
```

---

## 二、项目排期

### 阶段一：项目初始化 + 核心接口

**目标：** 跑通 Mock 服务 → CRM Backend → Chrome 插件的基本链路

| 任务 | 说明 |
|------|------|
| NestJS 项目初始化 | 脚手架、依赖安装、基础配置 |
| PBX 四个核心接口实现 | get_peer_status / get_curcall_in / get_curcall_out / cont_controler |
| 静态 HTML 响应模板 | 按真实平台格式编写固定响应数据 |
| 请求日志中间件 | 记录所有请求方便调试 |
| 基础联调 | Chrome 插件 → CRM Backend → Mock 服务跑通 |

### 阶段二：场景管理 + 动态状态

**目标：** 支持模拟完整的通话生命周期

| 任务 | 说明 |
|------|------|
| 场景配置文件设计与加载 | JSON 定义 + 运行时加载 |
| 通话状态时序模拟 | 振铃 → 接通 → 通话中 → 挂断的时间轴模拟 |
| 动态数据生成 | 随机电话号码、通话时长等 |
| 异常场景模拟 | 超时、错误码（401/403/500）、空响应 |
| 运行时场景切换 API | POST /mock/scenario 接口 |

### 阶段三：管理面板 + 联调验证

**目标：** 完善开发体验，确保与真实平台行为一致

| 任务 | 说明 |
|------|------|
| Mock 管理面板（可选） | 简单 Web 页面：查看请求历史、切换场景、触发事件 |
| 与 crm-backend 全流程联调 | 验证 WebSocket 推送、通话结束检测、去重逻辑 |
| 对比测试 | 录制真实平台响应，与 Mock 响应做格式对比 |
| 文档补充 | 使用说明、场景配置指南 |

---

## 三、测试说明

### 3.1 单元测试

针对 Mock 服务自身的功能正确性：

| 测试项 | 验证内容 | 方法 |
|--------|---------|------|
| get_peer_status 响应格式 | 返回 HTML 包含 `<table>`、`<tr>`、`<td>` 结构，状态颜色标签正确 | Jest |
| get_curcall_in 响应格式 | 有通话时返回 HTML 表格（被叫号码在第 2 个 `<td>`），无通话时返回 `無任何通話記錄` | Jest |
| get_curcall_out 响应格式 | 同上 | Jest |
| cont_controler 响应 | 返回正确的操作结果 | Jest |
| 场景加载 | JSON 场景文件正确解析和加载 | Jest |
| 状态时序 | 场景 timeline 按时间正确切换状态 | Jest（fake timers） |
| 异常场景 | 配置 error 场景时返回对应错误码 | Jest |

**示例测试用例：**

```typescript
describe('PbxController - get_curcall_in', () => {
  it('有通话时应返回包含被叫号码的 HTML 表格', async () => {
    // 设置场景为 incoming-call
    await service.setScenario('incoming-call');

    const response = await request(app.getHttpServer())
      .get('/modules/cc_monitor/get_curcall_in.php')
      .expect(200);

    // 验证 HTML 结构
    expect(response.text).toContain('<table');
    expect(response.text).toContain('<tr>');
    // 验证被叫号码可被 crm-backend 的 extractCalledNumber() 正确解析
    expect(response.text).toMatch(/<td[^>]*>\d+<\/td>/);
  });

  it('无通话时应返回繁体中文提示', async () => {
    await service.setScenario('idle');

    const response = await request(app.getHttpServer())
      .get('/modules/cc_monitor/get_curcall_in.php')
      .expect(200);

    expect(response.text).toContain('無任何通話記錄');
  });
});
```

### 3.2 集成测试

Mock 服务 + CRM Backend 联合调试：

| 测试项 | 验证内容 | 方法 |
|--------|---------|------|
| 代理链路连通 | CRM Backend 通过 `/api/plugin/proxy` 成功请求 Mock 服务并获取响应 | 手动 + curl |
| 数据存储 | 响应数据正确存入 CRM Backend 的 PostgreSQL webpages 表 | 手动查数据库 |
| WebSocket 推送 | `call-record:created` 事件正确触发并包含预期数据 | WebSocket 客户端监听 |
| 去重逻辑 | 轮询同一接口时，内容未变则不重复推送 | 观察 WebSocket 事件频率 |
| 通话结束检测 | 停止轮询后 3 秒内触发 `call-status:changed` (status: ended) | WebSocket 客户端监听 |
| 被叫号码解析 | `extractCalledNumber()` 能从 Mock 响应中正确提取号码 | 自动化脚本 |

**集成测试流程：**

```
1. 启动 Mock 服务（端口 3001，场景 incoming-call）
2. 启动 CRM Backend（端口 9000）
3. 使用 curl 模拟插件发送代理请求：
   curl -X POST http://localhost:9000/api/plugin/proxy \
     -H "Content-Type: application/json" \
     -d '{
       "url": "http://localhost:3001/modules/cc_monitor/get_curcall_in.php",
       "method": "GET",
       "headers": {"Cookie": "PHPSESSID=test123"}
     }'
4. 验证返回的 responseBody 包含预期的 HTML 表格
5. 检查 PostgreSQL 中新增的 webpage 记录
6. 通过 WebSocket 客户端确认收到 call-record:created 事件
```

### 3.3 对比测试

确保 Mock 响应与真实平台响应格式完全一致：

| 步骤 | 操作 |
|------|------|
| 录制 | 在能连接真实平台时，使用 Chrome 插件抓取真实响应并保存为 `.html` 文件 |
| 对比 | 编写脚本对比 Mock 响应与真实响应的结构差异（HTML 标签、属性、关键文本） |
| 修正 | 根据差异调整 Mock 的 HTML 模板 |
| 回归 | 确保修正后不影响 CRM Backend 的解析逻辑 |

**对比要点：**

- `Content-Type` 响应头一致（`text/html; charset=utf-8`）
- HTML 表格结构（`<table>` / `<tr>` / `<td>` 的层级和属性）
- `<td>` 中的 `align="center"` 等属性保留
- 颜色状态标签（`<font color='green'>` 等）格式一致
- 繁体中文文本完全匹配（`無任何通話記錄`、`綠色-待機` 等）

### 3.4 轮询场景测试

验证 Mock 服务在高频轮询下的表现：

| 测试项 | 验证内容 |
|--------|---------|
| 性能 | 1 秒 1 次轮询，持续 5 分钟，Mock 服务响应时间稳定 < 50ms |
| 状态流转 | 在 incoming-call 场景下，轮询过程中状态按 timeline 正确变化 |
| 内存 | 长时间运行无内存泄漏（请求日志不无限增长） |
| 并发 | 多个接口同时轮询（peer_status + curcall_in + curcall_out）互不干扰 |

---

## 附录

### A. 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| PORT | 3001 | Mock 服务端口 |
| MOCK_SCENARIO | idle | 启动时的默认场景 |
| RESPONSE_DELAY | 0 | 模拟网络延迟（毫秒） |
| LOG_REQUESTS | true | 是否记录请求日志 |

### B. 关键依赖关系

Mock 服务的响应格式必须兼容 `crm-backend` 中以下代码的解析逻辑：

| crm-backend 文件 | 方法 | 依赖的响应特征 |
|-------------------|------|----------------|
| plugin-data.service.ts:121-130 | HTML 检测 | 响应包含 `<html>` 标签或以 `<!DOCTYPE html` 开头 |
| plugin-data.service.ts:199-213 | identifyRecordType() | URL 包含 `get_peer_status` / `cont_controler` / `get_curcall_in` / `get_curcall_out` |
| call-record.service.ts:36-58 | extractCalledNumber() | HTML 表格第 2 行第 2 个 `<td>` 包含被叫号码 |
| call-record.service.ts:162-165 | shouldBroadcastRecord() | 无通话时响应包含 `無任何通話記錄` 文本 |
