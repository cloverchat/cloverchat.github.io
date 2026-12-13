# PARITY — the site vs the Android app

Goal: the website behaves exactly like the CloverChat Android app. The app is the
definition of correct; where the site differs, the site changes. Where a feature
cannot exist on the web, it is listed here with the reason instead of being
dropped silently.

## Sources checked

| | What | Where |
| --- | --- | --- |
| App | versionCode 131 / versionName 4.11, tag `v131`, commit `ad06b25` (2026-12-13 07:18 +0200) | github.com/acrft/cloverchat-android |
| Site | live build, `index.js?v=20261212-50`, repo commit `6685031` | https://cloverchat.github.io/ |

The brief named v130 (4.10) as the app. `v131` shipped after it: it fixes Arabic
strings the compiler had mangled (`??` instead of the emoji) and gives every
`AlertDialog` one dark style with Tajawal. Behaviour is otherwise identical to
v130, so the rows below hold for both, except the two dialog/encoding rows marked
**v131**.

Method: read the app tree (`app/smali`, `src-java`, `res`, `QA.md`,
`CHANGELOG.md`) and the site tree (`index.js`, `store.js`, `sw.js`,
`firebase-messaging-sw.js`, `index.css`, `index.html`), and diffed the live files
against the repo byte for byte — the deployed build matches the repo.

Status legend: **SAME** · **MISSING** (app has it, site doesn't) · **DIFFERENT**
(both have it, behaviour or look differs) · **APP-ONLY** (cannot exist on the web).

## 1. Sending and receiving

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 1 | Send text, 500-character cap | caps at 500 | caps at 500 | SAME |
| 2 | Message appears instantly, marked ⏳ until it is written | local echo + ⏳ in the stamp, cleared when the write lands | nothing is drawn until the write lands; no pending state | DIFFERENT |
| 3 | Offline send | `Outbox` queue on disk, flushed when the network is back, retries on failure | Firestore offline persistence queues the write; no pending UI, no retry feedback | DIFFERENT |
| 4 | Incoming messages appear live in the open chat | `child_added` stream + a poller watchdog that reconnects | `child_added` on a Firestore snapshot | SAME |
| 5 | Global chat (🌍 الشات العام) | `chat/` node, pinned first row | same node, pinned first row | SAME |
| 6 | Clover AI chat | `aiChats/<uid>/messages`, welcome line, history sent to the worker | same | SAME |
| 7 | Writes go to Firestore and are mirrored to the old RTDB | yes | yes (`store.js`) | SAME |

## 2. Delivery ticks and receipts

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 8 | Ticks on your own messages: ✓ sent, ✓✓ delivered, ✓✓ blue read | drawn from `rd` then `dlv` (blue `#4DA3FF` when `rd>0`) | **not drawn at all** — the message shows only the time | MISSING |
| 9 | ⏳ while the message is still going out | yes | no | MISSING |
| 10 | Who writes `dlv` | the recipient, when the chat is opened (with `rd` in the same write) | the recipient: `dlv` on arrival in a closed chat, `dlv`+`rd` when the chat is opened | SAME (site slightly earlier) |
| 11 | Who writes `rd` | the recipient, when the chat is opened, and by the "mark as read" notification action | the recipient, when the chat is opened | DIFFERENT (no notification action on the web) |
| 12 | Ticks refresh while you watch the chat | poller watches `dlv`/`rd` and redraws the stamp | nothing redraws (no ticks to redraw) | MISSING |

## 3. Message actions

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 13 | Reply: swipe the message, or pick "رد" | swipe + long-press action row | swipe + an always-visible ↩ button | DIFFERENT (interaction) |
| 14 | Reply quote inside the bubble and above the composer | yes | yes | SAME |
| 15 | Delete your own message, with a confirmation | long-press → حذف → dark dialog | 🗑 button → browser `confirm()` | DIFFERENT (dialog look) |
| 16 | Delete someone else's message | not offered | not offered | SAME |
| 17 | Edit a sent message | does not exist | does not exist | SAME (no gap) |
| 18 | Copy message text | does not exist | does not exist | SAME (no gap) |
| 19 | Every message carries its own buttons (reply on every bubble, delete on your own) | yes — a reply arrow on every bubble, a trash above it on your own | yes, same buttons in the same places | SAME |
| 19b | Long-press also opens an action row (رد / حذف) | yes, on top of the buttons | no long-press | DIFFERENT (minor) |
| 20 | Markdown/formatting in messages | same formatter (bold, italic, strike, code, tables, lists, quotes, spoiler, math) | same formatter | SAME |
| 21 | Link previews | YouTube card (title + thumbnail, cached) | YouTube card + a generic card (favicon + path title) for other links | DIFFERENT (site has more) |

## 4. Attachments and voice

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 22 | Send a picture from the gallery, compressed to a JPEG data URL | yes | yes (max 1000 px, q 0.7) | SAME |
| 23 | Other files, video, audio | none | none | SAME (no gap) |
| 24 | Voice notes | does not exist | does not exist | SAME (no gap) |

## 5. Notifications

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 25 | Notification when the app is closed | FCM push → one notification | FCM push. Fixed here: the site used to register `firebase-messaging-sw.js` on the same scope as `sw.js`, so each registration replaced the other and the push token was never attached to a worker that stayed alive. There is now one worker for offline and push. Whether the push worker delivers to web tokens is still unverified (needs a live test) | DIFFERENT (being verified) |
| 26 | One notification per message, no grouping | yes (v127, tag `c<chatId>#<time>-<seq>`) | tag is now `<chatId>#<messageId>`, so every message gets its own notification | SAME |
| 27 | Title = sender name, body = text or 📷 صورة | yes | yes | SAME |
| 28 | Sender's photo on the notification | yes, as the large icon | the sender's photo is passed as the notification `icon` when the payload carries it; the web has no large icon | DIFFERENT (closest the web allows) |
| 29 | WhatsApp-green accent | yes (v115) | the Web Notifications API has no colour; the accent comes from the OS theme | APP-ONLY |
| 30 | "رد" button inside the notification | yes (`ReplyReceiver` → outbox) | a browser cannot collect text from a notification | APP-ONLY |
| 31 | "تمييز كمقروءة" button inside the notification | yes (`ReadReceiver` → `Reads.markRead` + clear that chat's notifications) | the notification now carries a "تمييز كمقروءة" action, which desktop Chrome shows and Android Chrome ignores; it marks the chat read and clears its notifications | DIFFERENT (partial) |
| 32 | Tapping a notification opens that chat and clears that chat's notifications | yes | yes, both workers now close every notification whose tag starts with that chat id before focusing the tab | SAME |
| 33 | Notifications toggle in settings that shows the real permission state | yes | yes | SAME |
| 34 | Persistent silent keep-alive row ("شغال في الخلفية…") | yes (`KeepAliveService`, re-posted if dismissed) | nothing to keep alive | APP-ONLY |
| 35 | Samsung "no sleep / unrestricted battery" dialogs, shown once | yes | no such thing | APP-ONLY |

## 6. Profile and settings

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 36 | Photo, name, username (3–20, a–z 0–9 _), bio | yes | yes | SAME |
| 37 | Username uniqueness via a transaction | yes | yes | SAME |
| 38 | Linked Google/GitHub accounts, link and unlink | yes | yes | SAME |
| 39 | Phone link/unlink through the Telegram bot | yes | yes | SAME |
| 40 | Notifications state row | yes | yes | SAME |
| 41 | Log out with a confirmation | dark confirm dialog ("تسجيل الخروج من حسابك؟") | same dialog, same wording | SAME |
| 42 | Background-service state rows | yes | nothing to report | APP-ONLY |
| 43 | Update row: version, "تحقق من التحديث", download + install | yes (`UpdateRow`, GitHub release first, site `update.json` as fallback) | no equivalent | APP-ONLY (web equivalent: reload when a new service worker is waiting) |
| 44 | "الجديد في هذا التحديث" dialog once per version | yes (`seen_ver`) | no | MISSING (web equivalent: the same dialog after a new deploy) |

## 7. Sign-in and account

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 45 | App signs in through the site in the browser and comes back with tokens | `?app=1` → `alamchat://auth` | `appHandoff()` implements exactly that | SAME |
| 46 | Google, GitHub, Telegram OTP sign-in | done by the site, in the browser | yes | SAME (site is the sign-in surface for both) |
| 47 | Profile setup screen (name + username) after first sign-in | yes | yes | SAME |
| 48 | A user who signed in with Google before the record existed gets their name/photo back | app relies on the same heal step | `healOwnRecord()` | SAME |

## 8. Look and feel

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 49 | Arabic RTL | yes | yes (`dir="rtl"`) | SAME |
| 50 | Tajawal font | bundled in `res/font` and applied (v131) | Tajawal is loaded from Google Fonts, but `index.css` sets `font-family: system-ui…`, so the page renders in the system font | DIFFERENT |
| 51 | Dark-green patterned wallpaper inside chats only; portrait on a phone, landscape on a wide screen | `bg_portrait` / `bg_landscape` | same two images, by aspect ratio; removed on the contacts page | SAME |
| 52 | Bubble shapes, own-bubble square corner, sender name in the global chat | yes | yes | SAME |
| 52b | Stamp arrangement: avatar outside the bubble on the sender's side, time inside at the bottom-left, ticks to the **right** of the time | yes (checked against a device screenshot of v131) | same arrangement after the fix in commit 3 | SAME |
| 53 | Day separators اليوم / أمس / date | yes | yes | SAME |
| 54 | Time inside the bubble, Arabic-Indic digits with ص/م | yes (`%02d:%02d` → ٠-٩) | yes (`toLocaleTimeString("ar-EG")`) | SAME |
| 55 | Dialogs: dark card, rounded, Tajawal | one dark style for every dialog (v131) | the site now draws the same dialog (surface #192b31, radius 20, hairline border, accent primary button, muted cancel) for delete, logout and unlink | SAME |
| 56 | Emoji and Arabic glyphs render correctly | fixed in v131 (the compiler had mangled them) | fine | SAME (v131) |
| 57 | Unread badges, capped at 99+ | yes | yes | SAME |
| 58 | Chat list: AI row, global row, avatar, name, last message, time | yes | yes | SAME |
| 59 | Contacts page with sync and matched accounts | yes (READ_CONTACTS) | yes (Google People API, else the device contact picker) | SAME |
| 60 | User profile card: photo, name, @username, bio, "إرسال رسالة" | yes | yes | SAME |
| 61 | Chat menu → conversation info | yes | yes | SAME |
| 61b | Sender's photo in the chat header, next to their name | yes — photo, and a green circle with the name's first letter when there is no photo | yes — photo, and the same letter circle as the fallback everywhere an avatar appears | SAME |
| 61c | "الجديد في هذا التحديث" after a new build, once per version | yes (`seen_ver`) | same dialog, once per deploy (`cc_seen_ver`), plus a "فيه تحديث جديد — اضغط للتحديث" row when a new worker is waiting | SAME |

## 9. Read state, search, offline

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 62 | Last-read per chat | local prefs **and** `reads/<uid>/<chatId>` | local storage **and** `reads/<uid>/<chatId>`, pulled on sign-in and written on every read | SAME |
| 63 | Search a person by username or by phone number | yes | yes (worker `/phone/find`) | SAME |
| 64 | Open with no network and show cached chats | yes | yes (service worker + Firestore cache) | SAME |
| 65 | Offline/online feedback | ⏳ on the message, retries | toasts | DIFFERENT |

## What the web cannot do

- **Persistent keep-alive row** — a web page has no foreground service; the row
  only exists because Android needs one to stay alive.
- **Notification reply box and "mark as read" button** — inline reply is an
  Android notification feature. A browser cannot collect text from a
  notification. Desktop Chrome can show an action button; Android Chrome cannot,
  and the app's main use is on a phone.
- **Samsung battery / "no sleep list" dialogs** — device-specific, and the site
  is not installed as an app.
- **In-app APK update row** — the site *is* the update channel; the web
  equivalent is "a new version is ready, reload".
- **Ticks written by the app's poller** — not needed: the site reads the same
  fields.

## Fix order (highest impact first)

1. Draw the ticks and the ⏳ state on your own messages, from `dlv`/`rd`, in the
   app's colours, and refresh them live.
2. Apply the Tajawal font to the whole site.
3. One notification per message instead of replacing the chat's notification;
   use the sender's photo as the icon; keep the title/body rule.
4. Replace the browser `confirm()`/`alert()` dialogs with the app's dark dialog
   style.
5. Notification tap clears that chat's notifications; add a confirmation before
   logging out.
6. Sync read state to `reads/<uid>/<chatId>` so unread counts follow the account.
7. Long-press opens the message action row (keep swipe for reply).
8. Show a "new in this update" dialog once per deploy, and a reload row when a
   new service worker is waiting.
9. Small ones: generic link cards on the app side are out of scope for the site
   (the site already has them); the AI chat's always-visible buttons become the
   same long-press row as the rest.
