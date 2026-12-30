This is the first official **Tapumo** release. Tapumo is a free AI desktop agent for macOS, Windows and Linux, based on [Opensky](https://github.com/saadkamal/opensky) 0.9.11 by Saad Kamal and its contributors. It has its own name, logo and look, and it adds Groq and Agnes AI as connection choices.

### What Tapumo is

- **Your voice stays on your computer.** On Mac and Windows, Whisper turns speech into text locally. If you use a live model, your voice goes to that company, and Tapumo tells you which one under **Settings → Voice**.
- **You decide who sees your screen.** Sign in with ChatGPT, paste your own API key (OpenAI, Google, OpenRouter, Vercel, DeepSeek, TrustedRouter, Groq or Agnes AI), or keep everything local with your own server.
- **It works on macOS, Windows and Linux.** It opens apps, points to buttons, clicks, scrolls and types across windows.

### What’s better in this release

- **The screen changes while the AI thinks.** If a page finishes loading or a notification covers a button, Tapumo waits, shows the AI a new picture and lets it decide again. Before, it paused with “The target changed”.
- **Pages that keep moving.** Tapumo can click and type in a browser game, on an animated page or right beside a video.
- **Typing in web editors and terminals.** Some of them hide where the text goes. Tapumo typed there but said it wasn’t sure. Now it finds the text. A small line or animation at a text box no longer counts as typed text.
- **Close-ups.** If a close-up is out of date, the AI looks at the whole screen again instead of ending your request.
- **The microphone.** A click on it could get lost while the bar was changing. Now it counts.
- **“Click three dots”** does what it says instead of answering “No matching number”.
- **The spoken desktop checks no longer trip over the orb bar.** A verification check that measured where the app put the mouse treated the round stop button as a missing control. It now allows for the orb’s size, so the spoken checks match what the app really does.

### Linux

- Tapumo types into a text box that was already selected. Before, it clicked the box and stopped.
- With X11, it also types while something in the window moves. On GNOME with Wayland and on Hyprland, typing on such a page can still pause.
- Tapumo keeps opening at login after an update. If that stopped working for you, it repairs itself once you open this version.
- The bar stays in place when it appears.

### Safer dependencies

- `tar` was updated to 8.2.2 and `minimatch` to 11.0.25. Both close open advisories that affected how archives and file patterns are handled. The dependency audit in CI now passes.

### Still careful

A click or text for a changed place is never sent. The AI has to look again, at most twice, and then Tapumo pauses. If you press a key right after Tapumo clicks a text box, the text doesn’t follow you to another box.

### How we tested

- The same suites that run on every change: the unit and integration tests (`npm run check`), the desktop benchmarks, the smoke tests on a real Electron window, and the spoken checks on hosted Windows, macOS and Linux computers.
- The Windows ARM runner builds and tests the native speech and vision servers on `windows-11-arm`.
- The release downloads are checked after publishing: the checksums, the code signatures, the notarization ticket, the packaged speech servers, and the app compared against the checkout.
- The Apple silicon scroll fix that upstream Opensky shipped after 0.9.11 is **not** in this release.

### Thank you

@mantexz for finding that a small animation could pass for typed text, and @doominant for reporting the pauses in a browser game.

Tapumo's own changes on top of the Opensky 0.9.11 base: [the rebrand and setup](https://github.com/arthurwang110505-debug/tapumo/pull/3), [the spoken desktop fix](https://github.com/arthurwang110505-debug/tapumo/pull/4) and [the dependency updates](https://github.com/arthurwang110505-debug/tapumo/pull/5).
