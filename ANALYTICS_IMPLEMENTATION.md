# GA4 App Download Intent Tracking

Last updated: 20 October 2026

## Existing setup

- The static site initializes `gtag.js` once from `assets/js/navigation.js` with measurement ID `G-YS5KX79KBQ`.
- There is no Google Tag Manager container or second direct GA4 initializer in the site HTML. The Firebase configuration also contains the same measurement ID as a Firebase setting; it is not itself a second page-level `gtag.js` initializer.
- The shared script already tracks a few site interactions and decorates some outbound links with campaign parameters. App intent tracking is handled centrally by its delegated click listener.
- No cookie consent manager or consent-mode implementation was found in the repository. The existing analytics loading behavior is preserved; confirm the site's consent obligations and GA4 tag settings for the audiences and regions it serves.
- The pages are static HTML with ordinary document navigation, not a client-side routed application.

## Events

| Event | Trigger | Parameters |
|---|---|---|
| `app_cta_click` | A promotional internal link to `/app-links.html`. Explicit `data-cta-placement`, an ancestor with that attribute, `data-app-cta`, `data-engagement-link`, a `.btn` link, a CTA container (`.article-cta`, `.article-app-discovery`, or `.app-download-cta`), or the existing `.nav-download-link` class identifies promotion. | `source_page`, `cta_id`, `cta_location`, `destination`, `content_type` |
| `app_store_click` | A link to `apps.apple.com` or `play.google.com`. | `platform` (`ios` or `android`), `source_page`, `cta_id`, `cta_location`, `content_type`, `destination` (`app_store` or `google_play`) |

`cta_id` is a stable slug derived from the page path, CTA location, and platform unless the link supplies `data-cta-id`. Use `data-cta-placement` on the link or its CTA container to identify placements such as `hero`, `introduction`, `mid_stories`, `closing`, `preview`, `store_card`, and `footer`. Buttons in the homepage direct-path cards use `direct_path`; button links inside article callouts use `article_callout`. Existing links without JavaScript continue to work. Tracking uses the existing `gtag` queue and beacon transport; the handler does not cancel clicks or wait for analytics callbacks.

The handler emits only one custom app-store event for a store click. GA4 Enhanced Measurement may separately emit its automatic `click` event for outbound links; it is not the app conversion event and should not be added to app-store click totals. Whether Enhanced Measurement is enabled is a property setting and was not verifiable from this repository.

GA4's session attribution dimensions identify organic search and the session landing page. The implementation does not copy a landing page into storage or send a custom `original_landing_page` value, which avoids stale attribution across visits. No personal information or full destination URL is sent in these custom events.

## Legacy event migration and report impact

The October 20 implementation standardized both store destinations as `app_store_click` with `platform=ios` or `platform=android`. Before this change, iOS clicks emitted `app_store_click` plus `app_download_click`; Google Play clicks emitted `google_play_click` plus `app_download_click`. Internal download-page clicks emitted `app_download_intent`. These duplicate/legacy names are no longer emitted. The homepage “Download free” link also moves from `homepage_engagement_click` to `app_cta_click`; other homepage engagement links keep their existing event.

Update reports as follows:

- Replace `app_download_intent` with `app_cta_click` for promotional internal app-download links.
- Replace `app_download_click` and `google_play_click` with `app_store_click`, split by `platform` for iOS vs. Android.
- Historical `app_store_click` records are iOS-only and use the old `app_store` parameter. New records include `platform`; historical records therefore appear as `(not set)` for that dimension. Historical `google_play_click` records remain under their old name and are not retroactively renamed.
- Expect `homepage_engagement_click` counts for the “Download free” action to stop increasing; that action is now counted in `app_cta_click`.
- For pre-migration comparisons, combine old and new event names or annotate the change date. GA4 retains historical events, and this code does not send compatibility duplicates because that would double-count current store clicks.

## Coverage

The shared `navigation.js` is loaded by the homepage, app download page, existing articles, age pages and hubs, and the rest of the static pages. Consequently the event wiring applies site-wide. Internal app-CTA events are intentionally limited to designated promotional app-links links; ordinary article references and standard navigation links are not treated as promotional clicks. Store links anywhere on the site are tracked.

## GA4 setup and reporting

No GA4 property settings were changed by this code update. After confirming the events arrive, create event-scoped custom dimensions in **Admin → Data display → Custom definitions** for parameters needed in explorations:

- `cta_location`
- `platform`
- `content_type`
- `source_page`
- `destination`

`cta_id` is sent but may be high-cardinality; register it only if reporting by individual CTA ID is useful. The built-in event page path can also report the page where the event occurred, so `source_page` can be omitted from custom definitions if the built-in dimension meets reporting needs. New custom dimensions are not retroactive and can take 24–48 hours to become available after data is sent and the definition is created. Do not register a custom dimension for GA4's built-in landing-page or traffic-source dimensions.

Recommended Free form Exploration:

1. Use **Landing page + query string** and **Session default channel group** (or **Session source / medium**) as dimensions.
2. Add **Sessions** and **Event count** as metrics.
3. Filter Event name to `app_cta_click` or `app_store_click`; use separate tabs for each, or compare event-name values.
4. For store performance, add the registered `platform` dimension. For placement performance, add `cta_location`. For page-of-click analysis, use `source_page` or the built-in event page path dimension.
5. Use a session segment for sessions containing the relevant event when calculating unique sessions with a click. Filter session acquisition to Organic Search to compare organic performance with Direct, Referral, and Organic Social.

Interpretation:

- **Internal CTA click rate** = sessions containing `app_cta_click` / sessions that viewed at least one page with a designated app CTA.
- **Store outbound click rate** = sessions containing `app_store_click` / eligible sessions.
- **Organic visitor-to-store click rate** = organic sessions containing `app_store_click` / organic sessions.
- Keep event counts (raw clicks) separate from sessions containing the event (unique session rate). A store click records download intent, not an installation.

For the most accurate denominator, create a session segment or exploration condition for sessions that viewed pages containing designated CTAs; the site does not currently emit a separate CTA-impression event. GA4 session attribution is the source for landing page and channel reporting, while `source_page` describes the page where a click occurred.

## Bedtime article pilot

| Landing page | In-article placement | Later placement |
| --- | --- | --- |
| `/blog/bedtime-stories-for-2-year-olds/` | `after_first_story` | `closing` |
| `/blog/best-bedtime-story-apps-for-kids/` | `after_baboo_example` | `closing` |
| `/blog/bedtime-stories-with-morals-for-toddlers/` | `after_stories` | — |

Before measuring, follow the DebugView checks below on both platforms at every listed placement. Verify one `app_store_click`, the exact `source_page`, `cta_location`, platform and store destination. Exclude test traffic. The local tests exercise the handler with a mock collector and cannot establish receipt by GA4.

Record the release date for each page. Compare the first 28 complete days after release with the preceding 28 complete days, excluding release day, Sri Lanka and local hosts in both windows. Keep the original review period separate because the first-story placement changed before this release.

1. Group sessions by landing path, ignoring query strings. Record total and engaged sessions, then count sessions containing at least one `app_store_click` anywhere on the visit. Divide that count by total landing sessions. Keep raw taps separate.
2. Break clicks down by source page, placement and platform. One session can touch multiple placements. Do not sum the breakdown for the overall rate.
3. Compare Organic Search, Direct and Organic Social separately. Check brief Direct visits by landing page, hostname and referrer, and verify the `little_cup` campaign shows Pinterest and Facebook separately. A missing referrer alone does not identify a bot.
4. Compare first-time downloads in App Store Connect and Play Console for matching dates and countries. Record any changes in store campaigns or release timing. Avoid attributing a download to a website session without an attribution link.

For the next test, change one invitation at a time and watch whether the share of engaged sessions drops. Keep low counts visible alongside percentages.

## Search and article changes in December 2026

| Change date | Pages | What to compare |
| --- | --- | --- |
| Dec 15 | Five-minute stories by mood and the age-two guide | Store clicks after the first story and at the end |
| Dec 17 | Homepage, download page, age-two guide, five-app comparison and moral stories | Organic landing sessions, engagement and store-click sessions after the new offers |
| Dec 18 | Storytelling prompts, blog library, role play, trying new things and age-two guide | Search visits and use of the linked stories |
| Dec 18 | Five-app comparison | Reading and listening choices, search visibility and store clicks after the Baboo example |
| Dec 18 | Child-name and toddler reading guides | Search impressions and CTR after snippet edits |

For the combined release, compare Nov 19–Dec 16 with Dec 19–Jan 15, the first 28 full days after the SEO release. Exclude the two release dates. The first-story pilot overlaps the baseline and several changes shipped close together, so the comparison cannot isolate individual effects.

- Use finalized Search Console web results for all countries. Compare clicks, impressions, CTR and average position by page and separately by query, including “bedtime story app” and audio or player searches. Keep each segment’s scope consistent. Do not sum partial query rows to estimate page totals.
- Keep the five-app comparison title and description unchanged during observation. Review the December 3 version after 28 full days and account for the December 18 layout change before testing a title. Check mobile Core Web Vitals separately when field data is available.
- Use GA4 Organic Search landing sessions as the denominator. Count sessions containing a store click once, then split by platform where the dimension is available. Keep downloads and first story opens separate unless attribution links them to the visit.

## Validation and known limits

1. Open a page with a designated CTA and enable GA4 DebugView for the test browser (for example with Google Tag Assistant or a debug-mode setup).
2. Click an internal promotional link and confirm one `app_cta_click` with the expected page, location, content type, ID, and destination.
3. Click Apple and Google store links and confirm one `app_store_click` per click and the expected `platform` value. Confirm the browser navigates immediately.
4. Repeat on mobile and desktop. Confirm consent and ad-blocking behavior in the intended production environment.
5. Use Realtime to check event arrival; DebugView is better for checking event parameters. Property filters, consent, ad blockers, and network conditions can prevent events from appearing.

This repository check confirms one initializer in the shared script and one delegated click handler. It cannot confirm live delivery to the GA4 property, Enhanced Measurement settings, consent configuration outside this repository, or actual app installs. No key event/conversion has been configured; app-store clicks should only be marked as a key event if the business explicitly wants to treat download intent as a key event.

Run the local event wiring tests with `node --test tests/navigation-analytics.test.js`. They cover event names and parameter values for homepage, age-hub, age-article, article CTA, Apple, and Google Play clicks; ordinary editorial links; and single-event delivery without retired duplicate names.
