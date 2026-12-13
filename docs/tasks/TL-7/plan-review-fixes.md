# Plan: sửa các phát hiện review TL-7 Pha 1 (trellis-web, trellis-ai)

Jira: [TL-7](https://tama-nguyen.atlassian.net/browse/TL-7)

Trạng thái: **W1–W5 và W7 đã triển khai trên branch TL-7. W6 chờ backend Pha 2**. Viết 2026-12-13 từ review phần chưa merge của branch
`feat/TL-7-video-learner-progress`.

- Web: `origin/main..0abeee6`, 10 commit, 49 file.
- AI: `origin/main..c6002fa`, 1 commit.

Phía backend được sửa riêng trên branch `feat/TL-163-single-active-session` (xem
`trellis-backend/docs/tasks/TL-163/` và `docs/tasks/TL-7/README.md` bên backend).

## 1. Kết quả review

Không phá kiến trúc:

- Hướng phụ thuộc `app -> features -> entities -> shared` đúng.
- Query key đi qua factory, không có `fetch` thô.
- i18n đủ vi/en/zh; ẩn form chỉ để trải nghiệm, quyền thật nằm ở backend.
- `budget.json` không bị nâng.

Kiểm tra trước khi triển khai ngày 2026-12-13:

| Lệnh                                                                  | Kết quả                                                                                                                             |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`, `lint`, `format:check`, `i18n:check`, `npm test` | Qua                                                                                                                                 |
| `npm run contracts:check`                                             | Lỗi "Stale REST types": script đọc working tree trellis-backend bên cạnh, đang ở branch TL-163. Không do commit web gây ra (xem W5) |
| `npm run build`, `budget:check`                                       | Chưa chạy                                                                                                                           |
| trellis-ai: `ruff format --check`, `ruff check`, `mypy`, `pytest`     | Qua (56 passed)                                                                                                                     |

Kiểm tra sau khi triển khai (2026-12-13):

- Typecheck, ESLint, Prettier, i18n và Vitest đều qua (87 test). Production build thành công. Bundle budget có 8 cảnh báo, 0 lỗi.
- `contracts:check` qua với checkout backend ở branch khác. Đã kiểm tra bước chuẩn bị input CI bằng Git cục bộ và thông báo lỗi khi checkout thiếu revision.
- Chromium với mock: đăng nhập, dọn dữ liệu của tài khoản trước, đăng xuất, đăng nhập lại bằng tài khoản admin, mở Admin Settings. Cả ba phản hồi validation được giả lập đều hiển thị đúng thông báo riêng. Khi chỉ bật Google, trang đăng nhập hiển thị thông báo liên hệ quản trị viên.

## 2. Các việc cần sửa

| #   | Mức        | Vấn đề                                                                                                                                                              | Cách sửa                                                                                                                                                                                                                                                                                                                                                                                                               | File chính                                                                                                                                                                                                            |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W1  | medium     | `AuthMethods`, `AppConfig` viết tay, `authMethods?` tuỳ chọn; contract sinh ra đã có `AppConfig.authMethods` bắt buộc                                               | Re-export kiểu sinh từ contract (`components["schemas"]["AppConfig"]`, `["AuthMethods"]`) dưới tên domain. Bỏ `Partial` và nhánh trộn mặc định cho `authMethods`; giữ mặc định an toàn chỉ cho cache localStorage                                                                                                                                                                                                      | `src/shared/lib/featureFlags.ts`                                                                                                                                                                                      |
| W2  | medium     | Admin chỉ thấy thông báo chung cho `AUTH_LAST_METHOD_REQUIRED`, `AUTH_PASSWORD_REQUIRED`, `AUTH_PROVIDER_NOT_CONFIGURED`; `AUTH_SETTINGS_ERRORS` hiện chỉ mock dùng | Thêm `AUTH_SETTINGS_ERROR_MESSAGES` vào `authSettings.constants.ts`, gộp với `AUTH_ERROR_MESSAGES` khi gọi `getApiErrorMessage`. Thêm key i18n cho 3 mã lỗi ở cả vi/en/zh                                                                                                                                                                                                                                              | `src/entities/authSettings/authSettings.constants.ts`, `src/features/admin/settings/AuthMethodsCard.tsx`, `src/i18n/messages/*/adminAccess.json`                                                                      |
| W3  | medium     | Khái niệm đăng nhập nằm trong `shared/`; `featureFlagKeys.all` là `["appConfig"]`, tên gây hiểu nhầm                                                                | Tạo entity `src/entities/appConfig/`: `appConfig.api.ts` (`fetchAppConfig`), `appConfig.queries.ts` (`appConfigKeys`, hook dùng chung), `appConfig.constants.ts`. Chuyển `useAuthMethods` thành `useAuthMethods` của `entities/appConfig`. `useFeatureFlag` dùng chung query, `shared/lib/featureFlags.ts` chỉ còn phần cờ. Sửa mọi chỗ gọi và `invalidateQueries` sang `appConfigKeys.all`, không để file chuyển tiếp | `src/shared/lib/featureFlags.ts`, `src/shared/hooks/useAuthMethods.ts`, `src/shared/hooks/useFeatureFlag.ts`, `src/entities/auth/auth.queries.ts`, `src/entities/authSettings/authSettings.queries.ts`, các form auth |
| W4  | low/medium | `claimLocalData(user.id)` chạy trong `queryFn` của `useMe`, lặp lại mỗi lần refetch                                                                                 | Gọi một lần khi biết user: trong `RequireAuth` lúc `me` vừa sẵn sàng (dùng hàm so sánh trước khi ghi, không dùng effect để dẫn xuất state), hoặc trong `onSuccess` của `useLogin` cộng lần đọc `me` đầu tiên. Giữ đảm bảo: dữ liệu cục bộ của người khác bị xoá trước khi màn hình đọc nó                                                                                                                              | `src/entities/auth/auth.queries.ts`, `src/features/auth/guards/RequireAuth.tsx`                                                                                                                                       |
| W5  | low        | `contracts:check` đọc working tree trellis-backend bên cạnh, không đọc `schemaRevision` đã ghim                                                                     | Sinh từ `git show <schemaRevision>:contracts/...` của checkout backend; nếu revision đó không có thì báo rõ và dừng. Ghi lại trong `docs/ci.md`                                                                                                                                                                                                                                                                        | `scripts/generate-operations.mjs`, `scripts/check-contracts.mjs`, `docs/ci.md`                                                                                                                                        |
| W6  | low        | `LearnerTimeZoneSync` ghi đè người chủ động chọn UTC; mỗi lần ghi gửi lại cả hai giới hạn hằng ngày                                                                 | Cần backend hỗ trợ: trường `timeZoneSource` (`DEFAULT`/`BROWSER`/`USER`), hoặc nhận múi giờ khi tạo học viên. Chỉ đồng bộ khi nguồn là `DEFAULT`. **Chờ backend**; xem §4                                                                                                                                                                                                                                              | `src/features/learning/learner/video/shared/LearnerTimeZoneSync.tsx`                                                                                                                                                  |
| W7  | low        | Ba việc dọn dẹp, xem bên dưới                                                                                                                                       | Như bên dưới                                                                                                                                                                                                                                                                                                                                                                                                           | `src/features/auth/forms/LoginForm.tsx`, `clearVideoStudyLocalData.ts`, `files-to-delete.md`                                                                                                                          |

Chi tiết W7:

- Nút Google chỉ hiện "chưa khả dụng". Giữ nguyên tới TL-13/TL-66, nhưng ẩn nút khi
  `password = false`, để không thành lối cụt duy nhất.
- Xoá `LEGACY_LEARNER_KEY_STORAGE_KEY`, vì prefix `trellis.videoStudy.` đã khớp key này.
- `files-to-delete.md` còn ghi `PracticeLearners.java` là `pending manual deletion`, trong khi
  backend đã xoá ở `16ace29`. Cập nhật trạng thái.

Không sửa: `VIDEO_LEARNER_DEFAULTS` và `AUTH_METHOD_REASON_MAX_LENGTH` sao chép giá trị backend. Đây
là giới hạn UI; khi contract OpenAPI có `maxLength`/`maximum` thì lấy từ kiểu sinh ra. Ghi chú lại,
không làm ở đợt này.

## 3. Thứ tự commit (mỗi commit nhỏ, review riêng được)

Branch `feat/TL-7-video-learner-progress` đã push. Chỉ thêm commit mới, không viết lại lịch sử.

| #   | Commit                                                                              | Nội dung                                                        | Số file ước lượng |
| --- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------- |
| 1   | `refactor(app-config): move app config into its own entity`                         | W3: entity `appConfig`, key factory, sửa chỗ gọi; chưa đổi kiểu | ~10               |
| 2   | `refactor(app-config): take app config types from the contract`                     | W1                                                              | ~3                |
| 3   | `fix(admin): show specific messages for sign-in settings errors`                    | W2 + i18n 3 ngôn ngữ                                            | ~6                |
| 4   | `fix(auth): claim browser-local data once per signed-in account`                    | W4                                                              | ~3                |
| 5   | `fix(auth): hide the unavailable Google button when it is the only method` + dọn W7 | W7                                                              | ~3                |
| 6   | `build(contracts): check generated types against the pinned backend revision`       | W5                                                              | ~3                |
| 7   | `docs(tl-7): add the review fix plan and task index`                                | Plan này, README, `files-to-delete.md`                          | 3                 |

W6 làm sau, trong một commit riêng, khi backend có trường nguồn múi giờ.

Kiểm tra trước mỗi commit, chạy lần lượt: `npm run typecheck`, `npm run lint`, `npm run format:check`,
`npm run i18n:check`, `npm test`. Sau commit cuối: `npm run build && npm run budget:check`,
`npm run contracts:check` (sau W5), rồi chạy tay đăng nhập, đăng xuất, đổi tài khoản và trang Admin
Settings với mock (`npm run dev`).

## 4. Việc liên quan ngoài phạm vi đợt này

| Việc                                                                                                                       | Repo            | Thuộc                                                                            |
| -------------------------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------- |
| Sinh lại kiểu web cho `previousSessionReplaced`, xử lý `SESSION_REPLACED`, `REFRESH_TOKEN_SUPERSEDED`, cảnh báo thay phiên | trellis-web     | TL-167 (sau khi TL-163 merge)                                                    |
| Gộp refresh giữa các tab (Web Locks)                                                                                       | trellis-web     | TL-167                                                                           |
| Trường nguồn múi giờ cho W6                                                                                                | trellis-backend | TL-7 Pha 2                                                                       |
| Làm mới `contracts-snapshot/` (event `identity.session.replaced`) và `trellis_sdk/generated`                               | trellis-ai      | TL-163 Pha 4, chạy `scripts/update-contracts-snapshot.sh` sau khi backend export |
| Chặn token Google ở backend khi công tắc tắt                                                                               | trellis-backend | TL-7, đang ghi là lỗ hổng mở                                                     |

## Chuẩn hoá thời gian

Phần A áp dụng ở web. Ngày giờ từ API và event giữ nguyên dạng instant ISO 8601 có `Z`. Web hiển thị instant theo `Asia/Ho_Chi_Minh` và ngôn ngữ giao diện. Ngày lịch `YYYY-MM-DD` được định dạng ở UTC để giữ nguyên ngày trong mọi múi giờ.

`toApiDateTime` chuyển `Date` thành UTC có `Z`, hoặc chuyển giờ nhập từ form thành chuỗi có giây và offset `+07:00`. Contract hiện có `RoleGrantRequest.expiresAt`. Luồng cấp quyền đang dùng preview nên chưa có request thật cần chuyển đổi.

Preview luyện thi giữ múi giờ của kỳ thi để tính ngày và xử lý DST (`examPrep.time.ts`, `examPrep.preview.ts`). Giờ kỳ thi hiển thị cạnh tên múi giờ được định dạng theo đúng nhãn đó. Preview cấu hình phiên thi hiển thị lịch UTC đã ghi trên form. Việc đọc múi giờ thiết bị cho tuỳ chọn học viên và đồng bộ hồ sơ (W6) độc lập với định dạng hiển thị.

Kiểm tra phần A ngày 2026-12-13: typecheck, lint, format, i18n (4.475 key), 87 test và production build đều qua. Bundle budget có 19 cảnh báo và 0 lỗi. Dev server và Chromium đều dùng `America/New_York`; giao diện tiếng Anh với mock cho kết quả:

| Màn hình               | Instant                    | Giờ hiển thị       |
| ---------------------- | -------------------------- | ------------------ |
| Danh sách notification | `2026-11-01T09:00:00.000Z` | 1 Nov 2026, 16:00  |
| Lịch sử Admin Settings | `2026-12-13T05:08:44.683Z` | 13 Dec 2026, 12:08 |
| Video mở gần đây       | `2026-12-12T18:30:00Z`     | 13 Dec 2026, 01:30 |
