# Clients and the client portal (Phase 6)

## The isolation model
- A client **user** belongs to exactly one **Client** (company) via `user.client`. A company can have several users. Self-registered accounts have no company and can see nothing (`NO_COMPANY`).
- Every `/api/v1/portal/*` route runs `authenticate` then `clientScope`: role must be `client`, linked to an **active** company. The company id is taken **only** from the server-side user record (`req.clientId`). It is never read from the URL, query string or body, so a caller cannot ask for another company's data.
- Every portal query filters by `req.clientId`. Records of other companies return **404** (not 403) so ids cannot be probed. Malformed ids are 404.
- Staff and clients use separate route trees: clients get 403 on `/clients`, `/projects`, `/tasks`, `/conversations`, `/support-tickets`, `/leads`, `/users`, `/analytics`; staff get 403 on `/portal/*`.
- Explicit field projections on portal responses: no team, no `createdBy`, no internal notes, no `Client.notes`.
- Visibility flags: tasks are hidden from clients unless `clientVisible` is set; project updates with `clientVisible=false` are internal notes; ticket replies with `internal=true` are never returned to clients and never notify them.
- Deactivating a user, or setting a company to inactive/archived, blocks access on the next request.

## Features
Lead to client conversion (`POST /clients/from-lead/:leadId`, qualified or later leads only, optional portal invitation) - client CRUD and invitations - projects, milestones, tasks, client-visible updates and internal notes - completion % (by client-visible tasks if any, else milestones; Completed = 100) - conversations with per-side read status (polling, not websockets) - support tickets (open, in progress, waiting for client, resolved, closed; a client reply reopens resolved/waiting tickets) - in-app notifications (bell, mark read) - account settings (profile, email preference, change password signing out other devices, closure request that notifies staff and deletes nothing).

## Definitions
"Active project" in the portal overview = Planning, In Progress or Review (a new Pending project is not yet active).

## Related modules
Clients also see published SEO reports ([seo-audits.md](seo-audits.md)) and issued invoices and payments ([finance.md](finance.md)).

## Not built
Real-time messaging (Socket.IO; messages poll every 15-20 s), file attachments and shared files (needs object storage), task comments, kanban/calendar task views, a staff UI to start a conversation (the API exists), and email notifications beyond invitations, resets and invoice emails (everything else is in-app).
