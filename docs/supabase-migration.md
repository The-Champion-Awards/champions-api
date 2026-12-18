# Supabase Migration

What has to be replaced from Supabase and how the one-time switch-over works. See [architecture.md](architecture.md) for the target design and decision 1 (big-bang rewrite) for why there's no incremental migration.

## Current Supabase surface (what has to be replaced)

As of November 2026, from a schema-only `pg_dump` of the `public` schema:

- **Tables (22):** `accounts`, `movie`, `user_list`, `user_list_item`, `contender`, `media`, `bracket`, `bracket_round`, `bracket_item`, `bracket_match`, `bracket_vote`, `app_config`, `feature_requests`, `comments`, `comment_reactions`, `comment_reports`, `category`, `year`, `media_type`, `leaderboard`, `person`, `tv_season`
- **RPCs (13):** `get_leaderboard`, `get_user_list_items`, `save_user_list`, `get_user_list_counts`, `get_bracket`, `delete_account`, `get_comment_page`, `get_reply_page`, `get_subtree_page`, `get_comment_count`, `smart_delete_comment`, `restore_comment`, `add_comment`
- **Helper and trigger functions (3):** `count_all_replies` (reply counts and comment scores in `get_comment_page`), `check_parent_not_deleted` (trigger: blocks replies to deleted comments; becomes a check in the comments service, not a database trigger), `handle_new_user` (trigger on `auth.users`: creates the `accounts` row at sign-up; our `POST /auth/signup` creates it in the same transaction as the user)
- **Unused functions (2, not ported):** `get_comments` and `get_replies`, older versions of `get_comment_page` and `get_reply_page` that nothing calls
- **Row-level security (28 policies):** per-table rules like "users can only edit their own list"; these become authorization checks in routes and services
- **Auth:** email/password sign-up, sign-in, sign-out, forgot-password email, password change, auth-state stream (sign-up and reset come from the `SupaEmailAuth` widget in `lib/pages/auth/auth.page.dart`)
- **Storage:** user avatars
- **Logs:** request and error logs in the Supabase dashboard (replaced by pino → CloudWatch Logs)
- **Note:** `category`, `year`, `media_type`, and `get_leaderboard` are referenced as raw strings, not through `supabase.constants.dart`.
- **Note:** the client never queries `leaderboard`, `person`, or `tv_season` directly; the RPCs read and write them (`save_user_list` recalculates `leaderboard` points on every save).
- **Note:** the schema and function SQL exist only in Supabase and are not in version control. A local reference copy is kept outside the repo while porting.

## Switch-over plan (outline)

No data is migrated. The app has no real users yet, so nothing is copied from Supabase (no rows, password hashes, or avatar files), and the app can be offline during the switch.

1. Build and deploy the API against a fresh RDS database, created by the migrations and seeded with the reference data the app needs (years, categories, app config).
2. Release a Flutter build pointing at the new API.
3. Raise `min_app_version` in Supabase's `app_config` so any installs still on Supabase are prompted to update.
4. Shut Supabase down.
