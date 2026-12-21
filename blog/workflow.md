# Record a workflow and play it back

Record a workflow on a Mac in Wiggle, then play those steps back. Choose Workflow, press Record, and do the mouse clicks, typing, and shortcuts once. Play the saved workflow 1 to 99 times. It hits the same spots. Wiggle replays recorded steps. It is not a full macro tool for conditional logic.

By Noaman Khalil · November 2, 2026 · Updated December 21, 2026

Wiggle lets you record a workflow of steps and play it back. Shake the pointer to open it, choose Workflow or press W, then press Record and do the work once. When you press play, Wiggle runs those same clicks, typing, and shortcuts again.

To record mouse clicks on a Mac, do them once while Record is on, then play the workflow back. The same recording can cover a short run when you need to automate repetitive clicks on a Mac. Recording is enough for that. The replay stays on the spots you used.

## Key points

- Workflow is the fourth choice. The key is W.
- It records clicks, double-clicks, right-clicks, drags, scrolling, typing, and shortcuts.
- Play a saved workflow 1 to 99 times, at the speed you recorded.
- The workflow file stays on your Mac, in ~/Library/Application Support/Wiggle/workflows.json, and is never sent.
- It replays fixed spots. It does not use AI, read the screen, or adapt.
- Playback follows the recorded steps. Keyboard Maestro is the better fit for conditional macros.

## Picking Workflow

Shake the pointer to open Wiggle, then choose Workflow, or press W. Chat, Screenshot, and Voice are still there. Workflow is the mode that records what you do and plays it back. The other three are in [Chat, screenshot, or voice](/blog/chat-screenshot-or-voice/).

## Record it once

Press Record. The ring around the pointer turns red. From there Wiggle records clicks, double-clicks, right-clicks, drags, scrolling, typing, and keyboard shortcuts in any app. A small bar shows how many steps are in the recording.

Esc pauses and resumes. Nothing you do while paused is recorded, and that Esc is not saved as a step or passed on to the app. Stop by wiggling again, pressing stop on the bar, or using the menu bar. Then name the workflow, remove any stray steps, and save. Typed text shows as one step, like Type “hello”.

macOS withholds keystrokes typed into password fields, so passwords are never recorded. Esc cannot be recorded as a step.

## Play it back

Press play next to a saved workflow. You can run it 1 to 99 times in a row. It goes back to the same spots, at the speed you recorded. A small bar shows progress, like “Step 3 of 14 · run 2 of 5”, and it sits away from the spots the workflow clicks.

Esc pauses between steps. Esc again resumes. A wiggle, or the stop button, stops the run. A run also stops if a display is connected or disconnected, or if the Mac goes to sleep. Rename a workflow with the pencil button or by double-clicking the name. You can delete it too.

## Where it is stored

The workflow file stays on your Mac, in ~/Library/Application Support/Wiggle/workflows.json, and is never sent. Workflow needs Accessibility. macOS asks for that permission the first time you record or run a workflow.

## What it will not do

A workflow aims at fixed screen positions. Windows need to be where they were when you recorded. If a window moved, put it back, then press play. The spots themselves are covered in [A workflow replays the same spots](/blog/same-spots/).

Wiggle replays the steps you recorded. It is not a full macro tool for conditional logic. A run does not wait on a condition, pick a different path, or change because the screen looks different. It does not record audio.

Recording clicks and playing them back is also covered in [Mac Macro Recorder: Record Clicks and Play Them Back](/blog/automate-repetitive-clicks-mac/). Keyboard Maestro is more capable when you need complex or conditional macros. The comparison is [Wiggle and Keyboard Maestro](/compare/keyboard-maestro/).

Wiggle is in early access for Mac. Write to hello@jabble.si if you want to try it. There is no Wiggle account, the app has no analytics, and this site has no checkout.

## Questions

How do I record mouse clicks on a Mac? Open Wiggle, choose Workflow, press Record, and click through the steps. Stop, save the workflow, then press play.

Can I automate repetitive clicks on a Mac with this? Yes, when the clicks land on the same spots each time. Play the saved workflow 1 to 99 times. If a window moved, put it back first.

Can a workflow use conditions? No. Wiggle records a workflow and plays the same steps back. Keyboard Maestro is more capable when you need complex or conditional macros. See Wiggle and Keyboard Maestro.

What if a workflow goes wrong? Esc pauses between steps. Esc again resumes. A wiggle, or the stop button, stops the run.

Does this website record my pointer? No. The preview and the films do not record, replay, or move your pointer.
