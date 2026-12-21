# SERIE W X automatic publishing (Buffer)

The independent GitHub Actions workflow **Publish SERIE W X via Buffer** runs daily at 00:00 UTC (09:00 JST). It does not modify the blog publishing workflow or website files. GitHub scheduled runs may be delayed. It reads the latest card on the live blog, validates the article's structured publication date (today in JST), generates short text plus the live article URL, and finds the single connected, unlocked, unpaused X channel with handle @seriewaa. It checks recent Buffer history before creating a post, and skips when today's article is not live or a matching post exists. It does not automatically retry ambiguous failures.

## Setup

1. Create a free Buffer account.
2. Connect the official X account @seriewaa at https://publish.buffer.com/settings/channels.
3. Under Buffer Settings → API, create an API key that permits account/channel reads and post reads/writes. Never commit or share the key.
4. Add a GitHub Actions repository secret named `BUFFER_API_KEY` at https://github.com/nishinomasashi84-svg/seriewa-site/settings/secrets/actions.
5. Open Actions → Publish SERIE W X via Buffer → Run workflow. Keep `dry_run` checked. Confirm the target is @seriewaa and the logs say DRY RUN. Dry runs never create a post. The key is needed for a connection check; if absent, only the text preview is generated.
6. Allow the scheduled run, or manually uncheck dry_run only if an immediate public post is intended. Check the run logs and Buffer history for the actual X publication. Do not re-run unknown or failed posts without reviewing Buffer history.

Buffer limits and account state can change; check the free plan and usage in the dashboard. The workflow has no billing or upgrade operation. No separate AI API cost is needed because the post is derived from that day's already-written article. If a blog is late or missing, no old article is reposted.

API documentation: https://developers.buffer.com/guides/getting-started.html
