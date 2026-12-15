# Partlane Seller Screen Audit

Audit date: 26 June 2025

## Status and route notes

The audited repository is a React 19 + Vite DOM application. It has no Expo configuration, Expo Router files, or URL router. Routes below are the internal `Screen` state keys used by `src/App.tsx`.

Status values are **Complete**, **Partially complete**, **Missing**, and **Blocked**. “Complete” means the audited capability is functional, not merely visible.

## Implemented navigation targets

| Screen | Route | Implementation | Navigation | Interaction | Service | State | Validation | Loading | Empty | Error | Mobile | Tablet | Desktop | Tests |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dashboard | `screen:home` | Partially complete | Complete | Partially complete | Missing | Partially complete | N/A | Missing | Missing | Missing | Complete | Complete | Complete | Missing |
| Orders | `screen:orders` | Partially complete | Complete | Complete | Complete | Complete | N/A | Missing | Complete | Partially complete | Complete | Complete | Complete | Complete |
| Order details / fulfilment | `screen:order-detail` | Partially complete | Complete | Complete | Complete | Complete | Partially complete | Partially complete | N/A | Complete | Complete | Complete | Complete | Complete |
| Products | `screen:products` | Partially complete | Complete | Partially complete | Partially complete | Complete | N/A | Missing | Partially complete | Missing | Complete | Complete | Complete | Missing |
| Add product wizard | `screen:add-product` | Partially complete | Complete | Partially complete | Missing | Missing | Missing | Missing | N/A | Missing | Complete | Complete | Complete | Missing |
| Inventory | `screen:inventory` | Partially complete | Complete | Complete | Complete | Complete | Complete | Missing | Partially complete | Complete | Complete | Complete | Complete | Complete |
| Earnings | `screen:earnings` | Partially complete | Complete | Partially complete | Complete | Missing | N/A | Missing | Missing | Missing | Complete | Complete | Complete | Missing |
| More / module directory | `screen:more` | Partially complete | Complete | Partially complete | Missing | Partially complete | N/A | N/A | N/A | Missing | Complete | Complete | Complete | Missing |
| Support home, chat and tickets | `screen:support` | Partially complete | Complete | Partially complete | Partially complete | Partially complete | Missing | Missing | Partially complete | Missing | Complete | Complete | Complete | Missing |
| Notifications | `screen:notifications` | Partially complete | Complete | Partially complete | Complete | Partially complete | N/A | Missing | Partially complete | Missing | Complete | Complete | Complete | Missing |
| Branch listing | `screen:branches` | Partially complete | Complete | Partially complete | Complete | Complete | Missing | Missing | Missing | Missing | Complete | Complete | Complete | Missing |
| Settings | `screen:settings` | Partially complete | Complete | Partially complete | Missing | Partially complete | Missing | Missing | N/A | Missing | Complete | Complete | Complete | Missing |
| Settlement details | `screen:transactions` | Partially complete | Complete | Partially complete | Complete | Missing | N/A | Missing | N/A | Partially complete | Complete | Complete | Complete | Complete |
| Master catalogue | `screen:catalogue` | Partially complete | Complete | Partially complete | Complete | Partially complete | Missing | Missing | Complete | Missing | Complete | Complete | Complete | Missing |
| Bulk import | `screen:bulk-import` | Partially complete | Complete | Partially complete | Missing | Missing | Partially complete | Partially complete | N/A | Partially complete | Complete | Complete | Complete | Missing |
| Issue centre | `screen:issues` | Partially complete | Complete | Partially complete | Partially complete | Partially complete | N/A | Missing | Partially complete | Missing | Complete | Complete | Complete | Missing |
| Issue / dispute detail | `screen:issue-detail` | Partially complete | Complete | Partially complete | Partially complete | Partially complete | Partially complete | Missing | N/A | Missing | Complete | Complete | Complete | Missing |
| Reports and analytics | `screen:reports` | Partially complete | Complete | Partially complete | Complete | Missing | N/A | Missing | Missing | Missing | Complete | Complete | Complete | Missing |
| Financial documents | `screen:documents` | Partially complete | Complete | Partially complete | Missing | Missing | N/A | Missing | Complete | Missing | Complete | Complete | Complete | Missing |
| Promotions | `screen:promotions` | Partially complete | Complete | Partially complete | Complete | Partially complete | Missing | Missing | Partially complete | Missing | Complete | Complete | Complete | Missing |
| Reviews | `screen:reviews` | Partially complete | Complete | Partially complete | Complete | Partially complete | Partially complete | Missing | Missing | Missing | Complete | Complete | Complete | Missing |
| Staff | `screen:staff` | Partially complete | Complete | Partially complete | Complete | Partially complete | Missing | Missing | Partially complete | Missing | Complete | Complete | Complete | Complete |
| Login and security | `screen:security` | Partially complete | Complete | Partially complete | Missing | Partially complete | Missing | Missing | N/A | Missing | Complete | Complete | Complete | Missing |
| Registration centre / KYC | `screen:onboarding` | Partially complete | Complete | Partially complete | Complete | Partially complete | Missing | Missing | N/A | Missing | Complete | Complete | Complete | Missing |
| Global search | `screen:global-search` | Partially complete | Complete | Complete | Missing | Partially complete | N/A | N/A | Complete | N/A | Complete | Complete | Complete | Missing |
| Branch operations | `screen:branch-ops` | Partially complete | Complete | Partially complete | Complete | Complete | Missing | Missing | N/A | Missing | Complete | Complete | Complete | Complete |

## Missing or blocked requested screens

The following requested screens do not exist as independently navigable, fully functional screens:

- Authentication: login, OTP, seller registration, account recovery, mobile-number change.
- Catalogue: category details, subcategory details, brand search, vehicle search, product request tracking.
- Product management: product editor, specifications, image manager, fitment editor, pricing editor, approval/rejection detail, import history, bulk price update, bulk inventory update.
- Shop operations: business-hours editor, holidays, special hours, closure editor, service-area editor, branch activity history.
- Order exceptions: cancellation requests, seller cancellation form, out-of-stock flow, pickup delay, failed pickup, packaging issue, full activity timeline.
- Returns: separate return, replacement, refund, damaged, incorrect, missing, compatibility, evidence, response, tracking, and resolution-history routes.
- Finance: invoice listing/detail, tax summary, commission statement, settlement listing, transaction filters, generated/downloadable documents.
- Analytics: separate sales, product, branch, order, inventory, operations and finance reports; date picker and export preview.
- Promotions: edit, schedule, product picker, branch picker, rules editor, expired list and promotion detail analytics.
- Reviews: product/shop split, rating distribution drill-down and report-review flow.
- Staff: invitation status, staff profile, role/permission/branch editors, deactivation confirmation and activity details.
- Support: offline chat, ticket details as a route, attachment preview, reopen flow and resolution feedback.
- Security: login history, recovery, security preferences, restrictions, suspension appeal, data export, account deactivation detail and closure.
- Native-only screens and behavior: safe-area/keyboard-aware native forms, image/document picker surfaces, notification permission UI.

All native routes are **Blocked** until the repository is deliberately migrated from Vite/DOM to Expo Router. Android and iOS implementation cannot be marked complete from this codebase.
