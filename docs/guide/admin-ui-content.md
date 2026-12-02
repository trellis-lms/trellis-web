# Admin UI content guidelines

Applies to Trellis Admin, including mock screens under [TL-124](../tasks/TL-124/README.md).
Use the existing Astryx controls, semantic tokens and `vi`, `en`, `zh` messages.

## Write for the responsibility

Every screen should explain what is happening, who or what is affected, and the next useful action.
Lead with product features and people. Administrators are not assumed to understand distributed
systems, infrastructure, databases or model execution. Preserve internal domain names in code and
contracts; translate their meaning in the UI rather than renaming those contracts.

| Responsibility          | Default information                                                    |
| ----------------------- | ---------------------------------------------------------------------- |
| Organization management | People, courses, groups, learning access and affected learners         |
| Content review          | Quality, evidence and pending approval                                 |
| Data stewardship        | Sources, licenses, quality and downstream use                          |
| AI operations           | Tasks, resource use, costs and result quality                          |
| System operations       | Affected features, failed work, safe recovery and synchronization      |
| Technical operations    | Authorized diagnostic details, identifiers and infrastructure evidence |

Use capabilities and resource scope, never a display role name, to decide visibility and actions.
UI visibility is not authorization; runtime services must enforce the same policy when integrated.

## Default view and technical details

Default: feature/resource, meaningful status, user impact, last successful update when known, and a
contextual next action. Explain unknown information as unknown. Do not invent affected-user counts,
successful timestamps, automatic retry schedules or guarantees.

Put event/correlation IDs, consumer names, revisions, attempts and diagnostic errors in a collapsed
**Technical details / Chi tiết kỹ thuật / 技术详情** section, requiring the diagnostics capability.
Do not include raw payloads, personal data, credentials or unrestricted infrastructure controls.
Internal record IDs should not replace understandable feature or operation names.

## Shared glossary

| Internal concept        | English                       | Vietnamese                           | Simplified Chinese |
| ----------------------- | ----------------------------- | ------------------------------------ | ------------------ |
| Read model / projection | Data synchronization          | Đồng bộ dữ liệu                      | 数据同步           |
| Rebuild projection      | Restore displayed data        | Khôi phục dữ liệu hiển thị           | 恢复显示数据       |
| Reindex                 | Update search results         | Cập nhật dữ liệu tìm kiếm            | 更新搜索结果       |
| DLQ                     | Failed processing tasks       | Tác vụ xử lý thất bại                | 处理失败的任务     |
| Replay                  | Retry processing              | Thử xử lý lại                        | 重试处理           |
| Outbox backlog          | Pending deliveries            | Tác vụ đang chờ gửi                  | 待发送任务         |
| Consumer lag            | Pending data updates          | Dữ liệu đang chờ cập nhật            | 待处理的数据更新   |
| Grant / revoke          | Assign / remove role          | Cấp / thu hồi vai trò                | 分配 / 移除角色    |
| Session invalidation    | Sign out user                 | Đăng xuất người dùng                 | 退出用户登录       |
| Feature flag            | Feature availability          | Bật/tắt tính năng                    | 功能开关           |
| Token consumption       | AI resource usage             | Mức sử dụng tài nguyên AI            | AI 资源使用量      |
| Agent execution         | AI tasks                      | Tác vụ AI                            | AI 任务            |
| Dataset lineage         | Data origin and usage history | Nguồn gốc và lịch sử sử dụng dữ liệu | 数据来源与使用历史 |

Use the accurate feature-specific variant: update search, restore learning progress, synchronize
documents. Do not show rebuild and reindex generically for every resource. Specialist vocabulary
may remain in technical details when necessary for accuracy. Translate sentences naturally rather
than substituting words mechanically; preserve ICU placeholders across all three locales.

## Status, recovery and feedback

Waiting/in progress is normal asynchronous work. Processing failed means intervention may be
needed. Data may be outdated means users could see older information. Some functions may be
affected means degraded, not complete outage. Information unavailable never means healthy or zero.

Prefer automatic recovery when the actual policy supports it. If automatic attempts are exhausted,
say why a manual request is available. Do not simulate an automatic engine by claiming it exists.
Users without recovery rights receive an honest support/reporting next step; only provide a report
button when a functioning reporting workflow exists.

Privileged confirmations explain the specific feature, scope, expected impact, whether original
data changes, background behavior and cancellation/reversal limits. Require reason and explicit
confirmation. Preserve form input after failure and prevent repeated pending submits. Queueing a
job is not success of the recovery itself. Do not promise restored data or a completion time.

Keep demonstration controls in the collapsible scenario panel or an explicitly labeled simulation
section. Product error/empty/denied text should explain next steps without directing users to edit
fixtures or developer presets. Keep the global demonstration banner and local-only notices honest.

## Review checklist

- Check navigation, headings, columns, actions, statuses, form hints, confirmations and feedback.
- Confirm the default view answers the three product questions without opening technical details.
- Check that unauthorized diagnostics and recovery controls are absent, with scope checks retained.
- Inspect `vi`, `en`, `zh`, 375px layout, light/dark, keyboard and focus behavior.
- Run typecheck, lint, format, locale parity and build; retain normal repository contract/budget gates.
- Record what is a mock and what still depends on backend contracts; no Jira writes are implied.
