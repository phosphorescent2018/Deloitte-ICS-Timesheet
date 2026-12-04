# Mindigital Timesheet · 原型

Mindigital GDC 工时系统的独立 React 原型。当前目标不是替代生产系统，而是先在这里修改、验证和评审交互，确认后再移植到 Rust 生产仓库。

**原型站：** <https://phosphorescent2018.github.io/Deloitte-ICS-Timesheet/>

**生产交互基线：** Mindigital Timesheet V11.50（2026-11-30）

## 原型优先

1. 新需求先在本仓库实现。
2. 运行 `npm run verify`。
3. 在 GitHub Pages 原型上评审。
4. 只有明确要求后才移植到生产仓库、服务器和 Wiki。

GitHub Pages 自动部署只代表原型更新，不代表生产发布。完整边界见 [`docs/PROTOTYPE-PARITY.md`](docs/PROTOTYPE-PARITY.md)。

## 当前交互

- 登录页：中文默认、企业微信主登录、可展开邮箱验证码登录、ISO27001 标识、匿名反馈。
- 顶栏：中英文切换、填报/后台切换、用户手册、用户菜单。
- 月历：周一开排；未完成、部分、已完成、今天、选中和锁定状态分开表达。
- 日填报：工作地点浮层、工作项搜索、0.5 小时步进、需求、备注、行操作、复制上一个工作日、保存门禁。
- KI 关联：KI 是工作项同级的独立列；每个普通工作项可单选一个 KI，也可不关联，支持按 KI、KR 或目标搜索，复制上一天时一并保留。
- 团队工时：组长入口默认显示本周，可切到上一周；按成员展示每天填写状态、当周工时和未关联 KI 工时。
- OKR 配置：可新增、重命名、启用或停用 O / KR / KI，配置变化会同步到员工填报页的 KI 选项。
- 审批与非工作日：锁定日期先展示审批说明；非工作日只显示不可填写提示。
- Leave：系统 Leave 行只读，展示自动备注。
- 后台：基础配置、部门员工花名册、数据导出、匿名反馈、接口密钥五个页签。
- 基础配置：业务线 / 产品 / 投入目的摘要、维度编辑、组合启停、通知规则、在库账号。
- 响应式：桌面左右布局，390px 单列布局。

## 演示边界

- 登录是模拟的，不执行真实企业微信 OAuth、邮件验证码或 JWT 校验。
- 填报、用户、配置、反馈和密钥都只存在浏览器内存中，刷新后恢复演示数据。
- 需求搜索、花名册、导出、反馈和密钥为前端模拟。
- KI 目录、O / KR / KI 层级和工时关联均为 mock，不代表生产接口或权限模型。
- 团队范围、组员、每周工时和组长权限均为 mock。
- 用户手册链接打开生产手册。
- 真实服务端校验、权限、审计、通知投递和 Excel 生成不在原型范围内。

## 本地运行

```bash
npm ci
npm run dev       # http://127.0.0.1:5178
npm run verify    # TypeScript 检查 + 生产构建
```

`npm ci` 已通过补全 Rollup Android 可选依赖修复，GitHub Actions 可直接使用。

## 部署

推送到 `main` 后，`.github/workflows/deploy-pages.yml` 执行 `npm ci` 和 `npm run build`，发布 `dist/` 到 GitHub Pages。

## 目录

```text
src/prototypes/timesheet/
├── TimesheetApp.tsx        # 登录、顶栏、填报和后台切换
├── LoginPage.tsx           # 当前生产登录交互
├── Calendar.tsx            # 周一开排月历
├── DayEditor.tsx           # 日填报
├── ActivityPicker.tsx      # 工作项搜索浮层
├── KiPicker.tsx            # KI 搜索与单选浮层
├── TeamPage.tsx            # 组长周视图与 O / KR / KI 配置
├── RequirementPicker.tsx   # 需求搜索
├── LocationPicker.tsx      # 工作地点浮层
├── AdminPage.tsx           # 五个后台页签
├── production.css          # 从生产 V11.50 同步的样式基线
├── prototype-overrides.css # 原型专用兼容样式
└── lib/                    # 演示数据、日期、OKR、团队配置和模型
```

## 参考文档

- [`docs/PROTOTYPE-PARITY.md`](docs/PROTOTYPE-PARITY.md)：生产交互对齐范围与明确边界
- [`docs/TECHNICAL.md`](docs/TECHNICAL.md)：原型技术细节
- [`docs/PRODUCTION-DESIGN.md`](docs/PRODUCTION-DESIGN.md)：历史生产化设计参考

## Axhub Make

原型入口为 `src/prototypes/timesheet/index.tsx`，项目 id 为 `ics-timesheet`。`.axhub/make/` 保存项目身份与入口信息。
