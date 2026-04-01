# 远程执行与桥接架构

> 五种运行时模式 + Bridge 三层桥接，实现从本地到云端的透明切换

---

## 五种运行时模式

| 模式 | 场景 | 传输方式 |
|------|------|---------|
| **local** | 本地开发 | 直接调用 |
| **remote** | 云端托管 | HTTPS + WebSocket |
| **ssh** | 远程服务器 | SSH 隧道 |
| **teleport** | 企业零信任 | Teleport 代理 |
| **direct-connect** | 点对点 | 直连 WebSocket |
| **deep-link** | IDE 集成 | 本地 IPC |

### 模式适配器

```python
@dataclass(frozen=True)
class RuntimeModeReport:
    mode: str
    connected: bool
    detail: str

def run_remote_mode(target: str) -> RuntimeModeReport
def run_ssh_mode(target: str) -> RuntimeModeReport
def run_teleport_mode(target: str) -> RuntimeModeReport
```

**设计价值：** 上层代码不需要知道当前是本地还是远程执行。Bridge 层自动选择正确的传输方式。

---

## Bridge 三层桥接

### 跨语言桥接
Python <-> TypeScript 通过 JSON 快照实现元数据桥接。未来可能通过 JSON-RPC 实现运行时双向调用。

### 跨进程桥接
- REPL 桥接（replBridge）
- 消息传递（bridgeMessaging）
- 进程生命周期管理

### 跨网络桥接
- 远程桥接核心（remoteBridgeCore）
- WebSocket 传输
- JWT 身份验证
- 权限桥接（remotePermissionBridge）

---

## 安全三重保障

```
JWT 身份验证
    ↓ 每个远程会话需要有效 Token
WebSocket + TLS
    ↓ 低延迟 + 传输加密
权限桥接
    → 远程端权限 ≤ 本地端授权范围
```

**关键原则：** 即使远程服务器被攻破，攻击者也只能在本地授权范围内操作。

---

## Bridge 组件清单（31 个模块）

| 组件 | 职责 |
|------|------|
| `bridgeApi.ts` | 桥接 API 封装 |
| `bridgeMessaging.ts` | 消息传递协议 |
| `replBridge.ts` | REPL 在线执行 |
| `remoteBridgeCore.ts` | 远程桥接核心 |
| `jwtUtils.ts` | JWT 工具 |
| `sdkMessageAdapter.ts` | SDK 消息适配 |

---

## 通俗类比

五种模式就像五种"连接手术室的方式"——在本地医院、视频连线、安全专线、手机 App 都能操控手术机器人。Bridge 层是"信号中转站"，不管连接方式如何，指令都能准确传达。

---

*相关笔记：[权限与安全体系](./08-permission-security.md) | [启动引导流程](./02-bootstrap-flow.md)*
