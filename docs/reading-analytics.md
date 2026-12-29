# Baboo website engagement

On blog articles using navigation.js, milestones reset on a fresh page load. Back/forward cache restores keep progress. The script samples once per second while visible, pausing counts after 60 seconds without scrolling, tapping or typing. These are proxies. A stationary reader may be missed and a visible idle page may count for up to a minute.

| Event | Meaning |
| --- | --- |
| scroll_depth | Bottom of viewport reaches 25, 50, 75 or 90 percent of article height after scrolling. A jump can cross multiple thresholds. |
| reading_time | 30, 60, 120 or 180 cumulative seconds with the article on screen. |
| story_started | First paragraph at least half visible at a sample. |
| story_completed | First, middle and last paragraphs seen in order, with the middle seen after at least one third of the minimum time. Minimum in-view time is 10 seconds or one second per four words, whichever is longer. Short stories may fit on one screen. |
| app_cta_viewed | At least half the height of a store or app-page link is visible at a sample. Counted once per placement per page load. |
| app_store_click | Existing direct store link click. A click does not confirm a download. |
| related_article_click | Click on a different internal blog path within the article. |

For new stories add data-story-id with a stable short slug to each story heading. Place the story in a following .story-sample div or consecutive paragraphs. Keep parent prompts separate. Test on mobile before publishing.

Use the website GA4 property. For breakdowns check existing event-scoped dimensions before registering story_id, story_index, cta_placement, cta_variant, destination and percent_scrolled. Use active_seconds as a milestone label on reading_time, not a sum. Avoid registering it as a high-cardinality dimension across story completions. Use page path for the source. Keep reading milestones out of key events.

Compare sessions with a completion against sessions with a start for the same story and page. Count distinct story starts by story_id within a session for stories per visit. Compare sessions with an app_store_click after app_cta_viewed for the same placement and page against sessions with that view. A fast click can arrive before the first sample. Check raw events in GA4 before interpreting absent results. Report consent and blocking gaps. No extra identifiers, user-entered text or persistent storage are added.
