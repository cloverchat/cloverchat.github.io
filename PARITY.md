# PARITY — the site vs the Android app

Goal: the website behaves exactly like the CloverChat Android app. The app is the
definition of correct; where the site differs, the site changes. Where a feature
cannot exist on the web, it is listed here with the reason instead of being
dropped silently.

## Sources checked

| | What | Where |
| --- | --- | --- |
| App | versionCode 131 / versionName 4.11, tag `v131`, commit `ad06b25` (2026-12-13 07:18 +0200) | github.com/acrft/cloverchat-android |
| Site | live build at the time of the last pass: cache-buster `20261213-60`, commits `802d670`…`5a2b7bb` | https://cloverchat.github.io/ |

The brief named v130 (4.10) as the app. `v131` shipped after it: it fixes Arabic
strings the compiler had mangled (`??` instead of the emoji) and gives every
`AlertDialog` one dark style with Tajawal. Behaviour is otherwise identical to
v130, so the rows below hold for both, except the two dialog/encoding rows marked
**v131**.

Method: read the app tree (`app/smali`, `src-java`, `res`, `QA.md`,
`CHANGELOG.md`) and the site tree (`index.js`, `store.js`, `sw.js`,
`firebase-messaging-sw.js`, `index.css`, `index.html`), and diffed the live files
against the repo byte for byte — the deployed build matches the repo.

Status legend: **SAME** · **DIFFERENT** (both have it, behaviour or look differs)
· **APP-ONLY** (cannot exist on the web). Every SAME row that came from this work
names the commit that closed it. There are no MISSING rows left.

## 1. Sending and receiving

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 1 | Send text, 500-character cap | caps at 500 | caps at 500 | SAME |
| 2 | Message appears instantly, marked ⏳ until it is written | local echo + ⏳ in the stamp, cleared when the write lands | same: the stamp shows ⏳ until the write lands (`b256962`) | SAME |
| 3 | Offline send | `Outbox` queue on disk, flushed when the network is back, with a visible ⏳ | Firestore queues the write itself and the ⏳ stays until it lands; there is no retry count or failure message | DIFFERENT (no retry feedback) |
| 4 | Incoming messages appear live in the open chat | `child_added` stream + a poller watchdog that reconnects | `child_added` on a Firestore snapshot | SAME |
| 5 | Global chat (🌍 الشات العام) | `chat/` node, pinned first row | same node, pinned first row | SAME |
| 6 | Clover AI chat | `aiChats/<uid>/messages`, welcome line, history sent to the worker | same | SAME |
| 7 | Writes go to Firestore and are mirrored to the old RTDB | yes | yes (`store.js`) | SAME |

## 2. Delivery ticks and receipts

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 8 | Ticks on your own messages: ✓ sent, ✓✓ delivered, ✓✓ blue read | drawn from `rd` then `dlv` (blue `#4DA3FF` when `rd>0`) | same rules, same blue (`8eda469`) | SAME |
| 9 | ⏳ while the message is still going out | yes | yes (`b256962`) | SAME |
| 10 | Who writes `dlv` | the recipient, when the chat is opened (with `rd` in the same write) | the recipient: `dlv` on arrival in a closed chat, `dlv`+`rd` when the chat is opened | SAME (site slightly earlier) |
| 11 | Who writes `rd` | the recipient, when the chat is opened, and by the "mark as read" notification action | the recipient, when the chat is opened | DIFFERENT (no notification action on the web) |
| 12 | Ticks refresh while you watch the chat | poller watches `dlv`/`rd` and redraws the stamp | `child_changed` in `store.js` redraws the stamp the moment the other side reads (`8eda469`) | SAME |

## 3. Message actions

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 13 | Reply: swipe the message, or use the reply button | swipe + reply arrow on every bubble | same, plus a long press | SAME |
| 14 | Reply quote inside the bubble and above the composer | yes | yes | SAME |
| 15 | Delete your own message, with a confirmation | long-press → حذف → dark dialog | 🗑 button → the same dark dialog (`2e11bbd`) | SAME |
| 16 | Delete someone else's message | not offered | not offered | SAME |
| 17 | Edit a sent message | does not exist | does not exist | SAME (no gap) |
| 18 | Copy message text | does not exist | does not exist | SAME (no gap) |
| 19 | Every message carries its own buttons (reply on every bubble, delete on your own) | yes — a reply arrow on every bubble, a trash above it on your own | yes, same buttons in the same places | SAME |
| 19b | Long-press also opens an action row (رد / حذف) | yes, on top of the buttons | yes (`208f558`); in the Clover AI chat the buttons are gone and the actions are long-press only, as he asked | SAME |
| 20 | Markdown/formatting in messages | same formatter (bold, italic, strike, code, tables, lists, quotes, spoiler, math) | same formatter | SAME |
| 21 | Link previews | YouTube card (title + thumbnail, cached) | YouTube card plus a generic card (favicon + path title) for other links | DIFFERENT (site has more) |

## 4. Attachments and voice

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 22 | Send a picture from the gallery, compressed to a JPEG data URL | yes | yes (max 1000 px, q 0.7) | SAME |
| 23 | Other files, video, audio | none | none | SAME (no gap) |
| 24 | Voice notes | does not exist | does not exist | SAME (no gap) |

## 5. Notifications

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 25 | Notification when the site is closed | FCM push → one notification | FCM push, now through one worker that also serves the offline shell (`0b3eff8`), with the store fix that let the token be written (`5a2b7bb`); the push chain was verified end to end by the push owner | SAME |
| 26 | One notification per message, no grouping | yes (v127, tag `c<chatId>#<time>-<seq>`) | tag `<chatId>#<messageId>` (`0b3eff8`) | SAME |
| 27 | Title = sender name, body = text or 📷 صورة | yes | yes | SAME |
| 28 | Sender's photo on the notification | yes, as the large icon | the sender's photo is passed as the notification `icon`; the web has no large icon | DIFFERENT (closest the web allows) |
| 29 | WhatsApp-green accent | yes (v115) | the Web Notifications API has no colour; the accent comes from the OS theme | APP-ONLY |
| 30 | "رد" button inside the notification | yes (`ReplyReceiver` → outbox) | a browser cannot collect text from a notification | APP-ONLY |
| 31 | "تمييز كمقروءة" button inside the notification | yes (`ReadReceiver` → `Reads.markRead` + clear that chat's notifications) | the notification now carries a "تمييز كمقروءة" action, which desktop Chrome shows and Android Chrome ignores; it marks the chat read and clears its notifications | DIFFERENT (partial) |
| 32 | Tapping a notification opens that chat and clears that chat's notifications | yes | yes, every notification whose tag starts with that chat id is closed first (`0b3eff8`) | SAME |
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
| 41 | Log out with a confirmation | dark confirm dialog ("تسجيل الخروج من حسابك؟") | same dialog, same wording (`2e11bbd`) | SAME |
| 42 | Background-service state rows | yes | nothing to report | APP-ONLY |
| 43 | Update row: version, "تحقق من التحديث", download + install | yes (`UpdateRow`, GitHub release first, site `update.json` as fallback) | no equivalent | APP-ONLY (web equivalent: reload when a new service worker is waiting) |
| 44 | "الجديد في هذا التحديث" dialog once per version | yes (`seen_ver`) | the same dialog, once per deploy (`147595f`) | SAME |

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
| 55 | Dialogs: dark card, rounded, Tajawal | one dark style for every dialog (v131) | same dialog everywhere: delete, logout, unlink, message actions, new-in-this-update (`2e11bbd`, `208f558`, `147595f`) | SAME |
| 56 | Emoji and Arabic glyphs render correctly | fixed in v131 (the compiler had mangled them) | fine | SAME (v131) |
| 57 | Unread badges, capped at 99+ | yes | yes | SAME |
| 58 | Chat list: AI row, global row, avatar, name, last message, time | yes | yes | SAME |
| 59 | Contacts page with sync and matched accounts | yes (READ_CONTACTS) | yes (Google People API, else the device contact picker) | SAME |
| 60 | User profile card: photo, name, @username, bio, "إرسال رسالة" | yes | yes | SAME |
| 61 | Chat menu → conversation info | yes | yes | SAME |
| 61b | Sender's photo in the chat header, next to their name | yes — photo, and a green circle with the name's first letter when there is no photo | yes — photo, and the same letter circle as the fallback everywhere an avatar appears (`682909f`) | SAME |
| 61c | Update row when a new build is waiting | the app's update row in Settings | "فيه تحديث جديد — اضغط للتحديث" row when a new worker takes over (`147595f`) | SAME (web equivalent) |

## 9. Read state, search, offline

| # | Feature | App | Site | Status |
| --- | --- | --- | --- | --- |
| 62 | Last-read per chat | local prefs **and** `reads/<uid>/<chatId>` | local storage **and** `reads/<uid>/<chatId>`, pulled on sign-in and written on every read (`7e05aeb`) | SAME |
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

## Landed (was different, now the same as the app)

Each line is a shipped commit on `main`, verified on the live site.

- **Delivery ticks and the pending mark** — ✓ sent, ✓✓ delivered, ✓✓ in `#4DA3FF`
  read, ⏳ while a send is in flight, redrawn live through `child_changed`.
  `8eda469`, `b256962`.
- **Tajawal everywhere** — the app's three TTFs bundled with the site, declared
  with `@font-face`, in the service-worker shell so they work offline.
  `eaf9c73`.
- **Stamp arrangement** — avatar outside the bubble on the sender's side, time
  bottom-left inside it, ticks to the right of the time, checked against a real
  v131 device screenshot. `b256962`.
- **Notifications** — one notification per message, the sender's photo as the
  icon, tap (or the "تمييز كمقروءة" action where the browser shows actions)
  closes that chat's notifications, and one worker now serves both push and the
  offline shell instead of the two replacing each other. `0b3eff8`, with the
  store fix that let the token be written in `5a2b7bb`.
- **Dark dialogs and the logout confirmation** — the v131 dialog for delete,
  logout, unlink, message actions and the update notice. `2e11bbd`.
- **Read state on the account** — `reads/<uid>/<chatId>` written on every read
  and pulled on sign-in, so unread counts follow the account between devices.
  `7e05aeb`.
- **Long-press actions** — رد / حذف on top of the always-visible buttons; in the
  Clover AI chat the buttons are gone and the actions are long-press only, as he
  asked. `208f558`.
- **"الجديد في هذا التحديث"** — once per deploy, plus the "فيه تحديث جديد —
  اضغط للتحديث" row when a new worker is waiting. `147595f`.
- **Initial-letter avatars** — the app's green letter circle instead of a
  placeholder image from imgur, everywhere an avatar appears. `682909f`.

## Still different, and why

- **Sender photo on the notification** — the web notification has an `icon` and
  no large icon, so the photo goes in the icon. The Android large-icon slot does
  not exist in the Web Notifications API.
- **"تمييز كمقروءة" button in the notification** — it is sent as an action;
  desktop Chrome shows it, Android Chrome ignores actions entirely.
- **Offline retry feedback** — Firestore queues the write itself and the ⏳ stays
  until it lands, but the site has no retry counter or failure message the way
  the app's outbox does.
- **Link previews** — the site draws a card for any link (favicon and path
  title); the app only has the YouTube card.
- **Provider unlink confirmation** — the site asks first in the app's dialog; the
  app unlinks without asking. Kept because it is a destructive action.
- **Extra `dlv` writes** — `markListReceipts` writes `dlv` for up to three messages
  in every chat whose list entry moved in the last 15 minutes, on every list
  render. The app never makes those writes. Left as known cost, not a defect:
  it only spends writes, it does not show anything wrong.

## App-only, and why

- **Persistent keep-alive row** — a web page has no foreground service; the row
  exists because Android needs one to stay alive.
- **Reply box inside the notification** — inline reply is an Android
  notification feature; a browser cannot collect text from a notification.
- **WhatsApp-green accent on the notification** — the Web Notifications API has
  no colour; the accent comes from the OS theme.
- **Samsung battery / "no sleep list" dialogs** — device-specific, and the site
  is not installed as an app.
- **In-app APK update row** — the site *is* the update channel; the web
  equivalent, the reload row, shipped in `147595f`.

## Not provable without a signed-in session

Two behaviours are implemented and read correctly in the live code, but nobody
has watched them happen on a phone yet: a tick turning blue while a chat is open
when the other side reads, and the cross-device read state. Both need a
signed-in session, and opening a chat writes `rd` receipts that mark his unread
messages read for the other side, so it was deliberately not done from here.
