# Obsidian Palace — 60 秒内问完全库，并把长笔记收成闪卡

60 秒内，用你自己的 DeepSeek 或 Qwen 钥匙问完整座笔记库的因果，并把一篇长笔记收成可复习的知识图谱闪卡，翻译时保住原来的标题和列表。不用再全局搜索后把几篇笔记复制进网页版大模型。

## 90 秒快速体验

命令都来自本仓库 `package.json`：`npm test` 是 `vitest run`，`npm run build` 是 `node esbuild.config.mjs production`。冷启动时 `npm install` 可能超过 90 秒；装完之后，测试和构建就是这一步能核对的结果。

```bash
git clone https://github.com/magele758/obsidian-palace.git
cd obsidian-palace
npm install
npm test
npm run build
```

桥接尖刀：`obsidian-palace`

构建完成后，把 `main.js`、`manifest.json`、`styles.css` 拷进 `<vault>/.obsidian/plugins/obsidian-ai-translate/`，重启 Obsidian，在设置里启用 Obsidian Palace。

## 诚实对比（/vs）

| 维度 | 本项目 | 常见替代方案 / 旧工作流 |
| --- | --- | --- |
| 全库因果问答 | 用你自己的 DeepSeek 或 Qwen 钥匙，先在库里检索再回答 | 全局搜索后把几篇笔记复制进网页版大模型，上下文靠手拼 |
| 只查一个词 | 检索到的片段仍会发到你填写的接口 | Obsidian 自带搜索完全离线，只对关键词时更快，也更合适 |
| 安装 | 需要本机 Node.js 18 以上，构建后手动拷贝 | 社区插件市场的一键安装更省事；本仓库文档只提供本地构建后手动拷贝 |

## 不适用边界（When Not to Use）

- 不适合没有接口钥匙、必须全程离线的人。问答和翻译都会把笔记片段发到你填写的兼容接口。
- 不适合只想在社区插件市场点一下就装完的人。
- 不适合把它当成行情、下单或交易工具。
- 不适合还没打开全库检索、却以为默认就能搜完全库的人。全库文本检索默认关闭。
- Limitations: 代码执行依赖可选的外部沙箱钥匙，不填就不会跑代码。翻译保住标题和列表，不保证每一种自定义排版都原样不变。

## 实机演示与验证

仓库里没有产品界面 GIF。60 秒体验用仓库自带的测试和构建命令复核，再在 Obsidian 里走两条文档里写明的命令。

```bash
npm test
npm run build
```

`npm test` 跑的是 `vitest run`。构建出的三个文件拷进插件目录后，用命令 `Open AI Assistant` 提问，用命令 `Extract Knowledge from Current Document` 把当前长笔记收成闪卡。

---

# Obsidian Palace

[中文文档](./readme_cn.md)

> AI-powered knowledge management plugin for Obsidian

An intelligent assistant that transforms your Obsidian vault into an interactive knowledge base with AI Agent capabilities, Memory Palace (knowledge graph + flashcards), document translation, skill system, and cloud sandbox.

Supports **any OpenAI-compatible API** (OpenAI, DeepSeek, Qwen, Moonshot, SiliconFlow, etc.)

---

## Features at a Glance

| Feature | Description |
|---------|-------------|
| **AI Agent** | Chat with your vault using tools (search, read/write notes, execute code) |
| **Memory Palace** | Extract knowledge graphs and review with spaced repetition flashcards |
| **Document Translation** | Translate documents with format preservation |
| **Skill System** | Auto-load custom skills from `.claude/skills` directories |
| **Cloud Sandbox** | Execute Python/JavaScript code securely via E2B |
| **Vault QA** | Search entire vault with Obsidian + Grep hybrid search |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Obsidian Palace                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐          │
│  │  Chat View   │    │ Palace View  │    │  Translator  │          │
│  │  (Sidebar)   │    │   (Tab)      │    │   (Editor)   │          │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘          │
│         │                   │                   │                   │
│         └───────────────────┼───────────────────┘                   │
│                             ▼                                       │
│                    ┌────────────────┐                               │
│                    │  LLM Client    │◄──── OpenAI-compatible API    │
│                    │  (Streaming)   │                               │
│                    └───────┬────────┘                               │
│                            │                                        │
│         ┌──────────────────┼──────────────────┐                    │
│         ▼                  ▼                  ▼                    │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐              │
│  │   Agent     │   │   Graph     │   │  Chunker    │              │
│  │   Runner    │   │  Extractor  │   │             │              │
│  └──────┬──────┘   └─────────────┘   └─────────────┘              │
│         │                                                          │
│         ▼                                                          │
│  ┌─────────────────────────────────────────────────────┐          │
│  │                    Tool Registry                     │          │
│  ├──────────┬──────────┬──────────┬──────────┬────────┤          │
│  │  Search  │  Read    │  Write   │  List    │ Exec   │          │
│  │  Vault   │  Note    │  Note    │  Notes   │ Code   │          │
│  └──────────┴──────────┴──────────┴──────────┴────────┘          │
│                                                                     │
│  ┌─────────────────────────────────────────────────────┐          │
│  │              Vault QA (Text Search)                  │          │
│  ├─────────────────────┬───────────────────────────────┤          │
│  │   Obsidian Search   │        Grep Search            │          │
│  │   (Filename+Match)  │    (Regex/Keyword)            │          │
│  └─────────────────────┴───────────────────────────────┘          │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
User Input ──► Skill Matcher ──► Agent Runner ──► LLM API
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
              Tool: Search      Tool: Read        Tool: Write
                    │                 │                 │
                    └─────────────────┼─────────────────┘
                                      ▼
                              Obsidian Vault
```

---

## Installation

### Prerequisites

- Node.js 18+
- Obsidian 0.16.0+

### Manual Install

```bash
# Clone and build
git clone https://github.com/magele758/obsidian-palace.git
cd obsidian-palace
npm install
npm run build
```

Copy these files to your vault:

```
<your-vault>/.obsidian/plugins/obsidian-ai-translate/
├── main.js
├── manifest.json
└── styles.css
```

Restart Obsidian and enable **Obsidian Palace** in Settings → Community Plugins.

---

## Configuration

### LLM Settings

| Setting | Description | Example |
|---------|-------------|---------|
| **API Base URL** | OpenAI-compatible endpoint | `https://api.openai.com/v1` |
| **API Key** | Your API key | `sk-xxx...` |
| **Model Name** | Model identifier | `gpt-4o`, `deepseek-chat` |

### Provider Examples

| Provider | Base URL | Models |
|----------|----------|--------|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o`, `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat`, `deepseek-reasoner` |
| Qwen | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus`, `qwen-max` |
| Moonshot | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| SiliconFlow | `https://api.siliconflow.cn/v1` | Various models |

### Agent Settings

| Setting | Description | Default |
|---------|-------------|---------|
| Enable Agent Mode | Allow AI to use tools | On |
| Max Iterations | Tool-calling rounds per request | 10 |

### Sandbox Settings

| Setting | Description |
|---------|-------------|
| Provider | `Disabled` or `E2B` |
| E2B API Key | Required for code execution |
| E2B Domain | Optional custom domain |

### Vault QA Settings

| Setting | Description | Default |
|---------|-------------|---------|
| Enable Vault QA | Whole-vault text search | Off |
| Obsidian Weight | Search weight for Obsidian search | 0.6 |
| Grep Weight | Search weight for keyword matching | 0.4 |
| Max Results | Maximum results returned | 10 |

---

## Usage Guide

### AI Assistant

1. Open via **ribbon icon** or command `Open AI Assistant`
2. Select a document (optional) for context
3. Ask questions or use quick actions:
   - 📝 **Summary** — Concise document summary
   - 🔑 **Key Concepts** — Extract main concepts
   - ❓ **Generate Q&A** — Create Q&A pairs
   - 🔍 **Deep Analysis** — Thorough document analysis
   - 🧠 **Extract Knowledge** — Add to Memory Palace

### Memory Palace

1. Open via **brain icon** or command `Open Memory Palace`
2. Extract knowledge from documents:
   - Command: `Extract Knowledge from Current Document`
   - Context menu: Right-click → Extract Knowledge
3. Features:
   - **Graph View** — Interactive knowledge network
   - **Flashcards** — SM-2 spaced repetition review
   - **Statistics** — Track learning progress

### Document Translation

1. **Full document**: Command `Translate Current Document`
2. **Selection**: Select text → Command `Translate Selected Text`
3. Modes: New file, Append, or Replace

### Vault QA

When enabled, the AI agent can search your entire vault:

```
User: "Find all notes about machine learning"

Agent uses: search_vault_qa tool
         └── Obsidian Search (filename + content match)
         └── Grep Search (keyword/regex match)
         └── Hybrid ranking → Return top results
```

---

## Development

```bash
# Development mode (with sourcemap)
npm run dev

# Production build
npm run build

# Watch mode
npm run dev -- --watch
```

### Project Structure

```
src/
├── main.ts              # Plugin entry point
├── settings.ts          # Settings UI
├── chatView.ts          # AI chat panel
├── translator.ts        # Document translation
├── shared/
│   ├── types.ts         # Type definitions
│   └── llmClient.ts     # OpenAI-compatible client
├── agent/
│   ├── agentRunner.ts   # Legacy loop (optional fallback)
│   ├── palaceTools.ts   # Existing vault tools
│   ├── toolRegistry.ts  # Tool management
│   ├── loop/            # ppeng-agent-core agent-loop (default)
│   └── tools/           # Agent tools
├── palace/
│   ├── palaceView.ts    # Memory Palace UI
│   ├── knowledgeGraph.ts
│   ├── graphExtractor.ts
│   └── reviewScheduler.ts
├── skills/
│   ├── skillRegistry.ts # Skill matching
│   └── skillLoader.ts
├── sandbox/
│   └── e2bProvider.ts   # E2B integration
└── vault-qa/
    ├── hybridSearch.ts  # Text-based search
    ├── obsidianSearch.ts
    ├── grepSearch.ts
    └── qaTool.ts
```

---

## License

MIT © magele758
