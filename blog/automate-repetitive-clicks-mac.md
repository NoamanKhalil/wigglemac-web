# How do I automate repetitive clicks on a Mac without coding?

Record the clicks once and replay them. Wiggle’s Workflow records clicks, drags, scrolling, and typing in any app and replays them 1 to 99 times at the same spots. Apple’s Automator also records a task: click Record, do the steps, click Stop, and the recorded action is added to the workflow. Apple’s materials have called that Watch Me Do. Both play back the positions you recorded, so keep windows where they were.

By Noaman Khalil · November 29, 2026

## Key points

- Wiggle’s Workflow records clicks, double-clicks, right-clicks, drags, scrolling, typing, and shortcuts.

- Play a saved workflow 1 to 99 times, at the speed you recorded, at the same spots.

- It does not use AI, read the screen, or adapt. Esc cannot be recorded.

- Automator can record a task with its Record button. It also has a library of actions.

- Keyboard Maestro is a much larger macro app. Use it when you need conditions and loops.

## Record it in Wiggle

Choose Workflow, or press W, then press Record. The ring around the pointer turns red. Wiggle records what you do in any app. Press play and run it 1 to 99 times. The file stays on your Mac, in ~/Library/Application Support/Wiggle/workflows.json, and is never sent. Workflow needs Accessibility. macOS withholds keystrokes typed into password fields, so passwords are never recorded.

Record a workflow and play it back and A workflow replays the same spots are the longer guides. You do not write code for this.

## Automator’s Record button

Apple’s guide, Create a workflow in Automator on Mac (opens in a new tab), says you can click the Record button, complete the task you want to automate, and click Stop. The recorded action then appears in the workflow. Apple’s materials have called that recorded action Watch Me Do. Automator also has a library of actions you can add without recording, so it is a broader tool than a single replay.

A recorded replay aims at the positions you used. Put the windows back where they were before you run it.

## When you need more than a replay

Keyboard Maestro is far more capable for automation. Its own site describes flow control, conditions, and looping, plus actions you combine, on command or on a schedule. Wiggle’s workflow has none of that. It replays fixed spots.

Prices checked 2026-11-29. Keyboard Maestro’s site listed version 11 at US$36 plus applicable tax, as a one-time purchase with no subscription, and an upgrade at US$25. Wiggle and Keyboard Maestro quotes that page and says when to pick it instead.

Wiggle has no price yet. Early access is an email to hello@jabble.si. This site takes no payment.

## Questions

Does a workflow follow a button if the window moves? No. It aims at the same screen positions. Move the window back, then press play.

Do I have to write code? No. In Wiggle you record the clicks. You do not write a script.
