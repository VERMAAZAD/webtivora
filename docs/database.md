# Database reference

Generated from the Mongoose models (`npm run docs:database -w @webtivora/api`). Do not edit by hand. MongoDB, one collection per model. All money is stored as integer minor units with an explicit currency.

| Collection | Model | Fields | Indexes |
|---|---|---|---|
| `activitylogs` | ActivityLog | 7 | 6 |
| `blogcategories` | BlogCategory | 5 | 2 |
| `blogposts` | BlogPost | 17 | 7 |
| `casestudies` | CaseStudy | 16 | 3 |
| `clients` | Client | 11 | 3 |
| `conversations` | Conversation | 7 | 4 |
| `counters` | Counter | 2 | 2 |
| `faqs` | Faq | 9 | 2 |
| `invoices` | Invoice | 24 | 8 |
| `leads` | Lead | 35 | 10 |
| `leadactivities` | LeadActivity | 6 | 3 |
| `messages` | Message | 6 | 2 |
| `milestones` | Milestone | 7 | 2 |
| `notifications` | Notification | 7 | 3 |
| `payments` | Payment | 13 | 8 |
| `portfolioprojects` | PortfolioProject | 14 | 3 |
| `pricingplans` | PricingPlan | 17 | 2 |
| `projects` | Project | 13 | 5 |
| `projectupdates` | ProjectUpdate | 5 | 2 |
| `refreshsessions` | RefreshSession | 9 | 5 |
| `seoaudits` | SEOAudit | 11 | 5 |
| `seoissues` | SEOIssue | 15 | 2 |
| `services` | Service | 12 | 2 |
| `settings` | Setting | 5 | 2 |
| `supporttickets` | SupportTicket | 11 | 7 |
| `tasks` | Task | 12 | 3 |
| `testimonials` | Testimonial | 11 | 2 |
| `users` | User | 15 | 5 |

## ActivityLog (`activitylogs`)

**Fields:** `actor`, `action`, `target`, `targetType`, `meta`, `ip`, `createdAt`

**Indexes:**
- `_id` (default)
- `{"actor":1}`
- `{"action":1}`
- `{"createdAt":-1}`
- `{"action":1,"createdAt":-1}`
- `{"actor":1,"createdAt":-1}`

## BlogCategory (`blogcategories`)

**Fields:** `name`, `slug`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"slug":1}` **unique**

## BlogPost (`blogposts`)

**Fields:** `title`, `slug`, `excerpt`, `body`, `category`, `tags`, `authorName`, `featuredImage`, `seoTitle`, `metaDescription`, `canonicalUrl`, `status`, `publishedAt`, `readingMinutes`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"slug":1}` **unique**
- `{"category":1}`
- `{"tags":1}`
- `{"status":1}`
- `{"status":1,"publishedAt":-1}`
- `{"status":1,"tags":1,"publishedAt":-1}`

## CaseStudy (`casestudies`)

**Fields:** `title`, `slug`, `industry`, `overview`, `challenge`, `strategy`, `workCompleted`, `results`, `resultsVerified`, `images`, `services`, `status`, `publishedAt`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"slug":1}` **unique**
- `{"status":1}`

## Client (`clients`)

**Fields:** `name`, `website`, `country`, `industry`, `status`, `notes`, `sourceLead`, `createdBy`, `deletedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"name":1}`
- `{"status":1}`

## Conversation (`conversations`)

**Fields:** `client`, `project`, `subject`, `createdBy`, `lastMessageAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"client":1}`
- `{"lastMessageAt":-1}`
- `{"client":1,"lastMessageAt":-1}`

## Counter (`counters`)

**Fields:** `key`, `seq`

**Indexes:**
- `_id` (default)
- `{"key":1}` **unique**

## Faq (`faqs`)

**Fields:** `question`, `answer`, `category`, `order`, `status`, `publishedAt`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"status":1}`

## Invoice (`invoices`)

**Fields:** `number`, `client`, `project`, `currency`, `issueDate`, `dueDate`, `lineItems`, `discount.type`, `discount.value`, `discount.valueMinor`, `taxRatePercent`, `subtotalMinor`, `discountMinor`, `taxMinor`, `totalMinor`, `paidMinor`, `state`, `notes`, `issuedAt`, `overdueNotifiedAt`, `createdBy`, `deletedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"number":1}` **unique** sparse
- `{"client":1}`
- `{"state":1}`
- `{"state":1,"dueDate":1}`
- `{"deletedAt":1,"createdAt":-1}`
- `{"state":1,"issueDate":1}`
- `{"client":1,"issueDate":-1}`

## Lead (`leads`)

**Fields:** `reference`, `fullName`, `email`, `website`, `company`, `country`, `industry`, `service`, `challenge`, `message`, `source`, `channel`, `tracking.landingPage`, `tracking.referrer`, `tracking.utmSource`, `tracking.utmMedium`, `tracking.utmCampaign`, `tracking.submittedAt`, `status`, `priority`, `assignedTo`, `estimatedValue.amount`, `estimatedValue.currency`, `score.total`, `score.max`, `score.breakdown`, `followUpAt`, `firstResponseAt`, `lastActivityAt`, `duplicateOf`, `client`, `consentAt`, `deletedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"reference":1}` **unique**
- `{"email":1}`
- `{"service":1}`
- `{"source":1}`
- `{"assignedTo":1}`
- `{"deletedAt":1}`
- `{"status":1,"createdAt":-1}`
- `{"createdAt":-1}`
- `{"followUpAt":1}`

## LeadActivity (`leadactivities`)

**Fields:** `lead`, `type`, `actor`, `body`, `meta`, `createdAt`

**Indexes:**
- `_id` (default)
- `{"lead":1}`
- `{"lead":1,"createdAt":-1}`

## Message (`messages`)

**Fields:** `conversation`, `sender`, `senderRole`, `body`, `readAt`, `createdAt`

**Indexes:**
- `_id` (default)
- `{"conversation":1}`

## Milestone (`milestones`)

**Fields:** `project`, `title`, `description`, `dueDate`, `status`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"project":1}`

## Notification (`notifications`)

**Fields:** `user`, `type`, `title`, `body`, `link`, `readAt`, `createdAt`

**Indexes:**
- `_id` (default)
- `{"user":1,"createdAt":-1}`
- `{"createdAt":1}` TTL 15552000s

## Payment (`payments`)

**Fields:** `reference`, `client`, `invoice`, `amountMinor`, `currency`, `method`, `transactionReference`, `status`, `paymentDate`, `notes`, `recordedBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"reference":1}` **unique**
- `{"client":1}`
- `{"invoice":1}`
- `{"status":1}`
- `{"paymentDate":-1}`
- `{"status":1,"paymentDate":-1}`
- `{"invoice":1,"paymentDate":-1}`

## PortfolioProject (`portfolioprojects`)

**Fields:** `name`, `slug`, `description`, `role`, `url`, `skills`, `outcome`, `outcomeVerified`, `order`, `status`, `publishedAt`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"slug":1}` **unique**
- `{"status":1}`

## PricingPlan (`pricingplans`)

**Fields:** `key`, `name`, `summary`, `prices.USD`, `prices.GBP`, `prices.CAD`, `prices.AUD`, `period`, `features`, `featured`, `ctaLabel`, `ctaHref`, `visible`, `order`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"key":1}` **unique** sparse

## Project (`projects`)

**Fields:** `client`, `name`, `description`, `scope`, `services`, `status`, `startDate`, `dueDate`, `team`, `createdBy`, `deletedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"client":1}`
- `{"status":1}`
- `{"deletedAt":1,"createdAt":-1}`
- `{"deletedAt":1,"status":1,"createdAt":-1}`

## ProjectUpdate (`projectupdates`)

**Fields:** `project`, `author`, `body`, `clientVisible`, `createdAt`

**Indexes:**
- `_id` (default)
- `{"project":1}`

## RefreshSession (`refreshsessions`)

**Fields:** `user`, `family`, `tokenHash`, `expiresAt`, `revokedAt`, `userAgent`, `ip`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"user":1}`
- `{"family":1}`
- `{"tokenHash":1}` **unique**
- `{"expiresAt":1}` TTL 604800s

## SEOAudit (`seoaudits`)

**Fields:** `client`, `project`, `title`, `summary`, `auditDate`, `status`, `publishedAt`, `createdBy`, `deletedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"client":1}`
- `{"status":1}`
- `{"deletedAt":1,"createdAt":-1}`
- `{"client":1,"status":1,"publishedAt":-1}`

## SEOIssue (`seoissues`)

**Fields:** `audit`, `title`, `description`, `category`, `severity`, `affectedUrl`, `evidence`, `recommendation`, `status`, `priority`, `assignedTo`, `clientVisible`, `resolvedAt`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"audit":1}`

## Service (`services`)

**Fields:** `slug`, `title`, `short`, `intro`, `problems`, `benefits`, `deliverables`, `faqs`, `related`, `order`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"slug":1}` **unique**

## Setting (`settings`)

**Fields:** `key`, `value`, `updatedBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"key":1}` **unique**

## SupportTicket (`supporttickets`)

**Fields:** `reference`, `client`, `createdBy`, `subject`, `category`, `priority`, `status`, `assignedTo`, `replies`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"reference":1}` **unique**
- `{"client":1}`
- `{"status":1}`
- `{"updatedAt":-1}`
- `{"status":1,"updatedAt":-1}`
- `{"client":1,"updatedAt":-1}`

## Task (`tasks`)

**Fields:** `project`, `title`, `description`, `assignee`, `priority`, `status`, `dueDate`, `clientVisible`, `completedAt`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"project":1}`
- `{"assignee":1}`

## Testimonial (`testimonials`)

**Fields:** `quote`, `authorName`, `authorRole`, `company`, `verified`, `verificationNote`, `status`, `publishedAt`, `createdBy`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"status":1}`

## User (`users`)

**Fields:** `email`, `name`, `passwordHash`, `role`, `status`, `emailVerifiedAt`, `emailVerification`, `passwordReset`, `failedLoginCount`, `lockedUntil`, `lastLoginAt`, `client`, `emailNotifications`, `createdAt`, `updatedAt`

**Indexes:**
- `_id` (default)
- `{"email":1}` **unique**
- `{"role":1}`
- `{"status":1}`
- `{"client":1}`

## Notes
- **Soft deletion** (`deletedAt`): leads, projects, clients, invoices (drafts only), SEO audits. Queries filter it out. Issued invoices are never deleted.
- **Referential integrity** is enforced in the application (e.g. a project's client must be active; assignees must be active staff; a payment's currency is taken from its invoice).
- **Unique business identifiers:** lead reference, invoice number (gapless per year via `counters`), payment reference, ticket reference, blog/case-study/portfolio slugs, user email.
- **TTL:** refresh sessions (7 days after expiry) and notifications (180 days) expire automatically.
- Run `npm run db:indexes -w @webtivora/api` after any model change; `tests/indexes.test.ts` fails if a real query would do a full collection scan.
