# Typewriting Simulator: user guide

**English** · [Po polsku](PRZEWODNIK.md) · [back to the README](../README.md)

This document describes how to use the app. Installation is described in the [README](../README.md).

- [Two modes](#two-modes)
- [Clean copy](#clean-copy)
- [The sheet](#the-sheet)
- [Where your texts live](#where-your-texts-live)
- [The control bar and the settings](#the-control-bar-and-the-settings)
- [Printing](#printing)
- [Protection of your text](#protection-of-your-text)
- [Ways to start the app](#ways-to-start-the-app)

## Two modes

The switch in the control bar has two positions, *Classic* and *Modern*.

**Classic** is a classic typewriter. You can only add characters at the end. Backspace strikes the last character out with an x, as you would on a typewriter, and in the file the struck fragment is kept between `~~` marks, so you can see what was rejected. Arrow keys and pasting are off. The mouse wheel rolls the sheet back so that you can read earlier text, and the first keystroke returns to the typing line.

At the end of a line the machine behaves like a real one. The keys lock until Enter returns the carriage, and for the half second of the return you cannot type. A rejected keystroke gives a dull thud. Every such Enter is saved in the file as a line end, and a word that does not fit is broken with a hyphen. The setting *Carriage return in Classic mode* changes this: with *automatic*, a word that does not fit moves to the next line by itself.

**Modern** is modern writing on the same paper, in the same type and with the same sound. Lines wrap by themselves and you edit the whole text as in any editor, with a cursor, selection and pasting. In this mode the text lies on one continuous sheet, without page breaks.

Markdown characters such as `#` and `**` show on the sheet exactly as typed, because a typewriter does not change its typeface.

## Clean copy

The *Clean copy* button puts the text without the struck-out fragments on the clipboard, ready to paste into another program. The file on disk keeps the full record, strike-outs included.

Lines broken by the end of the typewriter line are joined back into a paragraph, and a word broken with a hyphen becomes one word again. Three things stay where they are:

- a line end placed earlier, before the end of the typewriter line,
- the end of a paragraph that takes several lines on the sheet, that is, a paragraph typed with automatic wrapping,
- the hyphen of a word such as “black-and-white”, if you repeated it at the start of the next line when breaking the word.

An empty line always separates paragraphs.

## The sheet

- The sheet takes almost the whole width of the window, and the only visible part of the machine is the platen at the bottom of the screen, with its paper bail. The type size follows the window width, so that a line fills the sheet from margin to margin.
- The sheet rises from behind the platen, line by line. The typing line is always just above the platen, and only the type guide moves sideways: the mark of the place where the next character will strike.
- A line has 62 characters. Seven characters before its end the bell rings.
- A sheet holds 30 lines. When it is full, it rolls out and the next one feeds in by itself. Scrolling back with the mouse wheel shows the sheets one above another, and each sheet after the first carries its page number. The division into sheets is only a view and leaves no trace in the `.md` file.
- At the first keystroke the control bar and the mouse pointer disappear and the browser goes full screen. The bar returns when you move the mouse. Esc returns from full screen to the window, and the app does not switch it on again by itself. On a Mac, a window that already fills the screen stays as it is, because there the switch to full screen is an animation of the whole screen. Full screen can be turned off in the settings.
- The top margin of the sheet carries a faint note with the folder and the file name. It shows where the text goes even when the bar is hidden. The note can be switched off in the settings and is never printed.

## Where your texts live

A text is created in the project folder you are working in. Any folder inside the root folder can be a project folder. Texts that belong to no project go to the drawer.

The root folder is chosen in the settings, in the *Root folder* part. *Change…* opens the system folder chooser on a Mac and a field for the full path on other systems. The app writes the choice to `config.json` (the `root` key, and `textsFolder` for the drawer). After a change the drawer stays where it was if it lies inside the new root folder. Otherwise it becomes the folder `Typewriting Simulator` inside the new root folder, and the texts from the previous drawer stay on disk where they were. The list of texts follows the files: texts that also lie inside the new root folder stay on the list, and the others come back when the root folder covers them again. When the root folder is given in the command that starts the app, it cannot be changed in the settings.

- **The folder stays until you change it.** A new sheet is created in the same folder as the previous one. When the app starts, it returns to the text you wrote last, together with its folder.
- **Choosing a folder.** The button with the folder name in the bar opens a search field. Type a fragment of the name, pick with the arrow keys and confirm with Enter. Before you type anything, the list shows the folders used recently.
- **The text follows you to a new folder.** A sheet that has no file yet only changes the place where the file will be created. If the text already has a file, choosing another folder moves the text there together with its file, so you can start writing in the drawer and decide on the place later. If the new folder already holds a file of the same name, the moved one gets `-2` added to its name. The message shown after the move has an *Undo* button.
- **A clean sheet in another folder.** Press *New sheet* first and choose the folder afterwards. The previous text then stays where it was.

A new file is named after the date and the first few words, for example `2027-01-15-dear-deadline-we-need-to.md`, and it is created once the sheet holds a few words. After that the text saves itself about a second after the last keystroke, and also when you switch to another window. Cmd+S (Ctrl+S on Windows and Linux) saves at once.

The *Texts* button shows the texts written recently in all folders, and below them the texts of the current folder. In a project folder the list holds only the texts written in this app. Other `.md` files in that folder, such as notes or a README, do not appear on it, and the app neither opens nor saves them.

## The control bar and the settings

The control bar looks like the body of the machine: it has the colour of its enamel, the buttons are dark, slightly convex keys, and the selected mode is the one red key. Below the keys there is a data row with the file name, the save status and the counters. The *Settings* button opens the sound, the volume, the carriage return, full screen, the font, the language, the *View* part and the root folder. The settings are remembered by the browser.

- **Sound.** The setting has three positions. *Everything* plays every keystroke. *Bell and carriage return* is meant for typing on a loud mechanical keyboard, which gives the key sound itself. *Silence* turns the sound off.
- **Font.** The field offers five typefaces, and a sixth appears once you add its file. A fresh installation types in Coslinum 52. All of them are described in [`KROJE.md`](KROJE.md).
- **Language.** In a browser set to any language other than Polish the app is in English, so there is nothing to set. The app also has a Polish version, which is why the field that fixes the language is labelled in both languages, *Język / Language*.
- **Counters.** The data row can show words, characters with spaces, reading-aloud time and the page number. The counters count the text without the struck-out fragments, the same text that goes into the clean copy. Reading time follows the pace set in the *View* part, 150 words per minute by default.
- **Words written today.** A separate counter shows how many words were added since midnight in all texts together, without the struck-out ones. Only what you write in the app counts. A text thrown into the basket stops counting until it comes back. The result of the day is also shown at the top of the list of texts.
- **Text type and length marks.** With the *Text type* button switched on in the *View* part, each text can get a type, for example a short post, a note or a blog post. A type has an intended length in characters, words or minutes of reading aloud, and two, three or four parts. The counter then shows how much of the intended length is written, and pencil marks in the left margin of the sheet show where each part and the whole text should end. For the part not written yet the marks are an estimate, drawn with a dashed line. The length, the unit and the number of parts of each type can be changed in the text type panel.
- **Throwing a sheet away.** With the *Throw away* button switched on in the *View* part, you can throw away the sheet you see. The only sheet goes to the basket together with its file, and you start with a clean one. From several sheets, the 30 lines of that one sheet disappear and the rest of the text moves up. The basket is the folder `discarded` in the drawer. The app never deletes anything from it, and its contents are listed at the bottom of the list of texts. The message shown afterwards has an *Undo* button, which works as long as nothing has been added to the text.
- **View.** Every extra has its own switch: the folder note, the page number and the length marks on the sheet, each of the counters, and the *Text type*, *Throw away* and *Print* buttons. The *Clean sheet* switch hides the folder note and the length marks and keeps the page numbers, so the screen shows only the sheet with its text.

## Printing

The *Print* button (or Cmd+P, Ctrl+P on Windows and Linux) prints the whole text in the typewriter face, black on white, without the paper texture, the platen and the note in the margin. Every sheet from the screen becomes one printed page of 30 lines. The layout fits both A4 and US Letter, and you choose the format in the print window. A 62-character line is 160 mm wide, about ten characters per inch, as on the machine. Pages from the second one on carry their number in the top right corner, unless the page number is switched off in the settings. Strike-outs stay struck with an x.

The header and footer with the date and the page address are added by the browser. You turn them off in its print window, and the app reminds you of that at the first print from the button.

## Protection of your text

- An empty sheet creates no file, and an empty text never overwrites a file that has content.
- If the file changes on disk outside the app (another editor, a sync service), the app puts saving on hold and asks whether to save the text from the sheet as a new file or to load the version from disk.
- Before the app opens another file or a new sheet, it saves the current text. If saving fails, the text stays on the sheet.
- If the server stops while you type, a warning appears under the typing line and the text stays on the sheet. When the server is started again, saving resumes by itself, provided the window with the text stayed open.
- Saving goes through a temporary file and a rename, so an interrupted save never leaves a cut-off file.
- The server listens only on this computer (127.0.0.1) and writes only `.md` files inside the root folder. Hidden folders and links leading outside are rejected.
- In a project folder the app saves only the files it created itself.
- At start the page checks the version of the server. If the server is older than the page, for example it has been running since yesterday and the code changed today, the data row shows “older server version, saving is on hold”. Saving comes back when you start the app again.

## Ways to start the app

- **The app icon on macOS.** The README says how to build it. A server started from the icon runs in the background until you log out. Opening the icon again uses the running server, and after a change in the code it replaces the server by itself. The icon remembers the path of the app folder, so build it again after moving the folder.
- **The file `Typewriting Simulator.command` on macOS.** A double click in Finder opens a terminal window with the server and the app in the browser. Closing the terminal window stops the server, and the text saved up to that moment stays in its file. Spotlight cannot start this file.
- **A command in the terminal**, on any system: `node server.js --window`.
- **Straight into a chosen folder:** `node server.js --window --folder ~/Documents/some-topic` opens a clean sheet in that folder.

The browser is set by the `browser` key in `config.json`. The value `"Safari"` (or the name of another program) opens the app in that program, an empty value opens the system default browser, and `"chrome-window"` opens a separate Chrome window without toolbars. In Safari, *Add to Dock* in the *File* menu gives the app its own window with an icon in the Dock.
