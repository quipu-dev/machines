# 纪元一验证记录

日期：2026-12-09（UTC）。范围：白皮书（消融前的 5.1）定义的纪元一——声明文件格式定稿、扫描器实现、一个真实资源接入，验证"摘要注入是否足以让模型正确发现并按需展开一个本机资源"。规范 1.0 未修改；本记录只陈述已验证与未验证的事实。

后续：本记录写完之后，规范与白皮书已降为 Draft 并按第 6 节的缺口做过一次消融，下文行号指向消融前的文本，缺口清单保留为当时的证据。

后续二：注入实验的两次探针都是引导式任务（明确要求"使用该资源"），不构成模型自发消费的证据。实际使用中观察到模型不会主动读取 `RESOURCE.md`，因此摘要块增加了一行固定提示（`Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.`），并写入规范契约。上表"摘要注入足以发现并按需展开"应读作"注入可达、正文可展开"；自发消费依赖该提示行。

后续三：重启宿主后复测，注入块已带提示行（子代理逐字引用确认）。非引导任务"`engines.dsh` 是否覆盖本机 DSH"中，模型的第一步就是读取 `machines/toolchain/RESOURCE.md`，再按正文取 `snapshot.txt`，最后用本机命令复核快照字段，说明提示行把摘要从线索变成了入口。附带一条环境事实：宿主会缓存已加载的模块，更换插件或其依赖后需重启才生效，原地重挂插件不会重载。

## 结论

| 验收项 | 证据 | 结论 |
|---|---|---|
| 声明文件格式定稿 | `spec/machines.spec.md` 1.0；`@machines/core` 按该格式解析 `examples/` 与真实声明 | 通过（格式本身有未定义边缘，见缺口清单） |
| 扫描器实现 | `packages/core` 纯读扫描；`pnpm test` 全绿 | 通过 |
| 一个真实资源接入 | `<repo>/machines/toolchain/`，含 `RESOURCE.md`、`snapshot.mjs`、生成的 `snapshot.txt` | 通过（本仓库 `.gitignore` 排除 `machines/`） |
| 摘要注入足以发现并按需展开 | 两个子代理探针：只看到摘要块，均自行定位并展开声明正文与数据文件 | 通过（受限于子代理通道，主会话未验证） |

## 机械证据

- 扫描 `examples/` 得到逐字节固定的摘要块，作为所有适配器的输出基线；`packages/core/test/scan.test.js` 断言该字节串。
- `packages/core` 覆盖：缺 `machines/`、非目录项、缺声明文件、缺 frontmatter、缺 `description`、空 `description`、CRLF/BOM、重复键、引号与块标量、排序与 locale 无关、二次扫描结果一致且不写文件、声明指向的数据缺失时照常返回（不探测可用性）。
- `packages/plugin-dsh` 覆盖：会话创建时注入的文本与 `core` 输出一致、`resume` 不重复注入、无 `machines/` 不注入、工作目录不可用不注入、扫描异常只记 warning 不影响会话创建。
- 真实资源快照由 `node machines/toolchain/snapshot.mjs` 生成；扫描 `<repo>` 得到 `- toolchain: 本机 DSH 工具链快照：node/pnpm/dsh 版本与 profile 列表，用来对齐插件的 engines 范围`。

## 注入实验

两次实验都是新建子代理（`agent/created` 触发注入），只读。

**探针 A：仓库内项目。** 子代理逐字引用了注入块；从摘要判断出 `toolchain` 与"DSH 插件 engines 版本范围"相关，读取 `machines/toolchain/RESOURCE.md` 全文，再按正文指引读取 `snapshot.txt`，报出快照 ID 与 dsh 版本。它自述未枚举目录，路径约定来自仓库公开文档。

**探针 B：裸项目。** 在一个没有 README、没有其他文档的项目里放一个 `build-cache` 声明；子代理逐字引用了注入块，用 `ls`/`find` 定位到 `machines/build-cache/RESOURCE.md`，按正文读到数据文件并报出 `cache-key`。这条路径不依赖任何仓库文档，说明摘要加常规目录枚举足以发现资源。

**共同结论**：摘要通道的载荷够用，正文确实按需拉取而非预注入；模型没有因为缺数据而误报资源可用。

## 注入通道的选择

规范只说"注入模型上下文"（`spec/machines.spec.md:66`），未定通道。适配器选择**可见的 user-role 上下文消息**，而不是 system prompt 段：

- 注入内容出现在会话记录里，验收时能直接看到模型被告知了什么，符合本纪元"验证摘要是否够用"的目的。
- 与同宿主上 `.vecindex`、HAP 的做法一致，不引入本规范特有的通道。
- 规范禁止写回（`spec/machines.spec.md:76`），消息注入不落盘。

子代理同样注入：它们不继承父会话的上下文消息。代价是 fork 型子代理可能同时继承父会话注入与本会话注入，产生重复；纪元一不覆盖该场景。

## 规范缺口（建议在 1.1 评审中澄清，非本次修改）

1. **项目根未定义。** `spec/machines.spec.md:13,16,65` 用 `<project>` 占位。实现约定：`core` 只接受显式 `projectRoot`，不向上查找、不读环境变量；纪元一适配器传会话 cwd。风险：从子目录启动会扫不到。
2. **畸形输入行为未定义，且与"不过滤"字面冲突。** `spec/machines.spec.md:38,65-66,76`。实现约定：无 frontmatter、无 `description`、空值、未闭合或不可读一律静默跳过；"不过滤"解释为不按可用性过滤。
3. **注入段落无字节级契约。** `spec/machines.spec.md:66-71` 只给示例。实现约定：`## Local resources` 加每条 `- name: description`，无额外说明行、无空行、无末尾换行。风险：不同适配器可合法产出不同字节串，`README.md` 要求的跨工具输出一致无法验收。
4. **"读取对应 RESOURCE.md"不自明。** `spec/machines.spec.md:70,73`：摘要行不含路径，块内也没有路径提示。探针 B 靠目录枚举补上了这一步。是否在块内加一行固定路径提示，是 1.1 的实质取舍。
5. **摘要载荷形态与白皮书不一致。** `spec/whitepaper.md:55` 称载荷为"一行文本"，规范示例是标题加 N 行。
6. **`description` 缺席的语义未定。** `spec/whitepaper.md:47` 暗示摘要可缺席，规范未写跳过、空条目还是报错。
7. **排序未定义。** 实现按目录名的 Unicode 码点升序、locale 无关；`spec/whitepaper.md:63` 只要求确定性。
8. **YAML 子集未定义。** `spec/machines.spec.md:36-38,52` 只给单行 plain 示例。实现支持 plain、单/双引号、`|`、`>`，统一折叠为一行；嵌套映射与多文档不支持。`yes/no` 类型推断、注释边界、重复键在不同解析器下会分叉，这是跨工具一致性的最大隐患。
9. **两个白皮书禁令需要收窄措辞。** `spec/whitepaper.md:41` 禁止跨引用，`spec/machines.spec.md:39` 说正文自由；`spec/whitepaper.md:59` 说扫描"无分支、无回退"，但缺目录、坏文件必然是分支。建议限定为"不按可用性分支/过滤"。

## 未验证与限制

- **GUI 主会话**：只验证了子代理通道。主会话（新开对话）是否同样收到注入块、用户在会话记录里是否看到该行，需人工确认。
- **其他 agent 工具**：仅有 DSH 适配器，跨工具可移植性未验证（属纪元二）。
- **正文准确性**：探针 B 发现声明里写的再生成命令在目录中不存在。规范不校验正文，模型会如实报告该缺陷；这是正文维护问题，不是扫描问题。
- **平台**：仅在当前 Linux 运行机验证；Windows 路径与 CRLF 只做了单测覆盖。

## 复现

```bash
pnpm install
pnpm test
node --input-type=module -e "import {scanMachines,renderLocalResources} from './packages/core/index.js'; const r=await scanMachines(process.cwd()); console.log(renderLocalResources(r))"
```

安装与回滚（当前 profile）：

```text
plugin_manager(action="install_bundle", target="<repo>/packages/plugin-dsh")
plugin_manager(action="remove_bundle", target="@machines/plugin-dsh")
```
