# New features: prototype

Run `node docs/design/features/serve.mjs` from the project folder, then open http://localhost:5203. The grey bar at the top changes the screen, the language, the menu and the state. The address keeps your choice.

The earthquakes, towns and existing sentences are the real ones from `src`. **The visitor reports are made up**, and "Use my location" is only pretended.

## To choose: the menu on a phone

"Now", "Near me", "History" and "What to do" do not fit beside the name on a phone.

|          | A. Second line                                               | B. Bar at the bottom                                    |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| Strength | Same as on a computer. Never covers anything                 | Always in reach of the thumb                            |
| Weakness | 40 pixels higher, so the headline starts lower. Scrolls away | Always covers 60 pixels. Small text, and it needs icons |

**Chosen on 2026-12-27: B, the bar at the bottom.** My recommendation was A. The plots and the safety page need the height more than the menu does.

## Files

- `safety-text.js` has the safety advice in both languages, with the source of every line, and `write-reader-list.mjs` makes the list for the native reader from it. Both and the list are not in the repository until a native reader has approved the Burmese, so the prototype only runs on the computer that has them.
- `words.js`: new sentences for the other two screens.
- `app.js`, `style.css`: the prototype. The real pages are built with the site's own components in steps 2 to 4.

## Checked

13 states, English and Burmese, at 1440, 390 and 360 pixels, with both menus, in Chrome: nothing is cut off, no sideways scrolling, no errors. The town search, "Use my location", sending a report, its two error messages and taking it back work.

Not checked: screen readers, other browsers and real phones. That happens with the real pages.
