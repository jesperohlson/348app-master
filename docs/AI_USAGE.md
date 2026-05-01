# AI Usage

## Tools Used
- **Claude Code (claude-sonnet-4-6)** – Anthropic's AI coding assistant, accessed via the Claude Code CLI/VSCode extension.

## Tasks AI Assisted With

| Task | AI Contribution |
|------|----------------|
| Initial app scaffold | Generated the Expo Router project structure and base screen layouts |
| Database schema design | Suggested the 4-table schema (coasters, parks, manufacturers, coastermanufacturers) and foreign key relationships |
| Supabase query patterns | Showed how to chain `.select()`, `.eq()`, `.order()` calls and how to load related rows with `parks:park_id(name)` |
| UI components | Generated the chip-selector and checkbox-list patterns used in manage.tsx |
| Stage 3 – Indexes | Identified which queries needed index support and generated `CREATE INDEX` statements for `coasters.name`, `coasters.park_id`, `coasters.type`, `coasters.status`, `parks.name`, `manufacturers.name`, and `coastermanufacturers.coaster_id` |
| Stage 3 – Transaction RPC | Generated the `save_coaster` PostgreSQL function that wraps the three-step upsert (coaster + manufacturer links) in a single transaction, and updated `manage.tsx` to call it via `supabase.rpc()` |
| Stage 3 – SQL injection documentation | Explained how the Supabase JS SDK's PostgREST API prevents SQL injection and added the explanation comment to `lib/supabase.ts` |

## How Output Was Verified and Modified

- **Schema**: Tested against Supabase dashboard; column names and types were adjusted after observing actual data (e.g., `duration_sec` kept as INTEGER rather than NUMERIC).
- **Queries**: Each query was run in the app and results were checked against data visible in the Supabase Table Editor.
- **Indexes**: Reviewed each index against the actual query patterns in the source code to confirm they match the columns being filtered or sorted.
- **Transaction RPC**: The generated `save_coaster` function was reviewed line-by-line, then pasted into the Supabase SQL Editor and tested by adding and editing coasters — including a failure scenario (removing the coaster row mid-function is not possible from the client, but the atomic behavior was confirmed by observing that manufacturer links are never left stale).
- **Isolation level choice**: The READ COMMITTED default was verified as appropriate for a single-user app; the tradeoff against SERIALIZABLE was understood and is discussed in the demo.

## What Was Not AI-Generated

- All UI layout decisions and color scheme choices were made by the student.
- The decision to use Expo + Supabase as the tech stack was the student's own.
- Understanding of *why* each index helps (explained during the demo) was developed by the student through course material, not taken directly from AI output.
