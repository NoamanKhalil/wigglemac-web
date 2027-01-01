# Wiggle — Product Doc

An early-access Mac assistant. Shake your mouse and it appears at the cursor, so you can chat, take a screenshot, ask out loud about what is on screen, or record and replay clicks and typing.

- **Platform:** macOS app
- **Status:** Early access for Mac. The site button is **Get early access**, which opens email to hello@jabble.si with the subject Wiggle early access. No price listed; the site takes no payment
- **Live URL:** https://wigglemac.com
- **Repository:** [NoamanKhalil/wigglemac-web](https://github.com/NoamanKhalil/wigglemac-web) (this website)
- **Maker:** Jabble Super Intelligence Inc. Contact on this site is email only. This site does not publish a telephone number or a street address.

## Core

- Shake to open: move the pointer back and forth five times, quickly, in under a second. Slow moves and drags are ignored. The pointer turns into a rainbow arrow.
- Four modes, picked each time: Chat (C), Screenshot (S), Voice (V) and Workflow (W).
- Chat: ask in writing about whatever is on screen, without leaving the spot where you got stuck.
- Screenshot: taken only when you choose Screenshot, never in the background. The website preview does not capture your screen.
- Voice: ask out loud. It runs only when you choose it; it is not an always-on microphone.
- Workflow: records clicks, double-clicks, right-clicks, drags, scrolling, typing and shortcuts in any app, then replays them 1 to 99 times at the same spots and speed.
- Workflow limits: it replays fixed screen positions, does not use AI or read the screen, cannot record Esc, and stops if a display is connected or disconnected or the Mac sleeps. It needs Accessibility permission.
- Models: Apple Intelligence (on-device, on Macs that have it), a local model through Ollama, or your own Claude or OpenAI key (that question goes to the provider).
- Private: no Wiggle account. The app does not ship with analytics. Workflows stay in ~/Library/Application Support/Wiggle/workflows.json and are never sent; passwords are never recorded. This website loads Google Tag Manager.

## Plans and pricing

- Early access: **Get early access** on the site, or email hello@jabble.si. The site lists no price and takes no payment. Writing does not buy a license.

## Site and content

- Guides on the blog, and comparison pages for ChatGPT for Mac, Claude Desktop, Apple Intelligence, Raycast Pro, and Keyboard Maestro.

## Agent readiness

- llms.txt, Markdown homepage (`index.md`), robots.txt Content-Signal: search=yes, ai-input=yes, ai-train=no.
- Read-only MCP server card with tools get_wiggle_overview, get_wiggle_contact and list_wiggle_pages.
