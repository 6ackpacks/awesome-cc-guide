# 快照驱动移植模式

> 不翻译代码，只提取灵魂。JSON 快照作为新旧系统的契约。

---

## 核心理念

传统重构：逐行翻译源码 → 翻译出来的代码继承了原始代码的所有问题

**快照驱动移植：**
1. 从原系统导出**元数据快照**（JSON）
2. 快照作为"规范文档"指导新系统实现
3. 通过**一致性审计**验证对齐程度
4. 新旧系统通过快照建立"契约"关系

**通俗解释：**
给老房子拍照、测量尺寸、画平面图。然后用新材料按图纸盖新房。新房可以用更好的工艺，同时保证布局一致。

---

## 快照文件体系

### archive_surface_snapshot.json — 归档表面快照
```json
{
  "archive_root": "archive/claude_code_ts_snapshot/src",
  "total_ts_like_files": 1902,
  "command_entry_count": 207,
  "tool_entry_count": 184
}
```

### commands_snapshot.json — 命令快照（207 条）
### tools_snapshot.json — 工具快照（184 条）

### subsystems/*.json — 29 个子系统快照
每个快照记录：`archive_name`、`module_count`、`sample_files`

---

## 占位符模块模式

29 个子系统全部建立了 Python 包目录：

```python
# assistant/__init__.py（典型占位符）
SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / 'reference_data' / 'subsystems' / 'assistant.json'
_SNAPSHOT = json.loads(SNAPSHOT_PATH.read_text())

ARCHIVE_NAME = _SNAPSHOT['archive_name']
MODULE_COUNT = _SNAPSHOT['module_count']
SAMPLE_FILES = tuple(_SNAPSHOT['sample_files'])
PORTING_NOTE = f"Python placeholder for '{ARCHIVE_NAME}' with {MODULE_COUNT} archived references."
```

**价值：**
- 第一天就有完整的包结构
- 支持多人并行认领移植
- IDE 自动补全和重构工具正常工作
- `parity_audit.py` 自动检测完成度

---

## 一致性审计机制

### parity_audit.py — 自动审校员

```python
@dataclass(frozen=True)
class ParityAuditResult:
    archive_present: bool
    root_file_coverage: tuple[int, int]     # (已完成, 总数)
    directory_coverage: tuple[int, int]
    total_file_ratio: tuple[int, int]       # (Python, TS)
    command_entry_ratio: tuple[int, int]    # (已有, 目标207)
    tool_entry_ratio: tuple[int, int]       # (已有, 目标184)
    missing_root_targets: tuple[str, ...]
    missing_directory_targets: tuple[str, ...]
```

### 审计维度

| 维度 | 映射数 | 说明 |
|------|--------|------|
| 根文件覆盖率 | 18 个 | TS 文件 → Python 文件 |
| 目录覆盖率 | 30 个 | TS 目录 → Python 包 |
| 命令条目 | 207 个 | 全覆盖 |
| 工具条目 | 184 个 | 全覆盖 |
| 文件数量比 | Python / 1902 | 整体进度 |

### 输出报告
```markdown
# Parity Audit
Root file coverage: **18/18**
Directory coverage: **27/30**
Missing directory targets:
- native_ts
- moreright
- vim
```

**工程价值：** 在每次 CI 运行时发现退步，确保移植只前进不后退。

---

## 移植策略总结

| 策略 | 描述 |
|------|------|
| 元数据优先 | 先提取快照，后实现功能 |
| 增量替换 | 占位符 → 最小实现 → 完整实现 |
| 分层验证 | 单元测试 + 集成测试 + 一致性审计 |
| 保守移植 | 权限默认拒绝，安全第一 |

---

*相关笔记：[不可变数据与类型安全](./07-immutable-data.md) | [十大工程启示与实战案例](./13-engineering-insights.md)*
