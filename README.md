<p align="center"><img src="docs/logo.png" alt="Typewriting Simulator" width="640"></p>

# Typewriting Simulator

> A writing app that looks and works like a typewriter, only on your screen. Its productive friction makes you write more slowly and deliberately, and helps you concentrate. Classic typefaces and the feel of an old machine on good paper make composing a text a pleasure.

**English** · [Po polsku](README.pl.md)

![A sheet of paper with a typewritten letter to a deadline, rising from behind a typewriter platen](docs/screenshot-en.jpg)

## From the author

I'm a journalist and I'm interested in artificial intelligence. I test on myself how using it changes our mental work.

For some time I have been trying to cope with the overload of stimuli, with the fact that so many things distract us. At the start of my career people still wrote on typewriters, and I learned to type on one too. It occurred to me that writing on a typewriter gives the kind of focus we badly need. Operating the machine slows the writing down and makes you concentrate on the text. Composing a text also becomes an aesthetic experience again.

I don't know yet how I will use this app. Perhaps for first drafts, which most of us will then work on with the help of AI. Or perhaps the other way round: first we gather a lot of thoughts, and once we have a picture of the situation, we work it out on the typewriter.

You are welcome to use it. Please send comments to marcin.sawicki@rewolucjaai.com.

Marcin Sawicki

## What it is

Typewriting Simulator is a small app that runs on your own computer and opens in the browser. You type on a sheet of paper rising from behind the platen, every key has its sound, and the text is a plain Markdown file on your disk the whole time. When you finish, you open it in any editor or hand it over to an AI for further work.

- **Two modes.** Classic is a classic typewriter, on which you type forward only. Modern is modern writing and editing on the same paper, in the same type and with the same sound.
- **The sound** comes from a recording of a real Olivetti Lettera 22, with the margin bell before the end of a line and the carriage return.
- **The type** is Coslinum 52, a typeface made for this app from the impressions of a 1952 typescript. Four more typefaces wait in the settings.
- **Printing** gives a typescript, black on white, 30 lines to a page.
- **Everything stays on your computer.** The app works without an account, without passwords and without an internet connection.

## Installation

You need [Node.js](https://nodejs.org) 18 or newer and a current browser. There are no packages to install. The app was written and is used on macOS with Safari; on Windows and Linux it starts with the same command.

```bash
git clone https://github.com/martinmajsawicki/typewriting-simulator.git
cd typewriting-simulator
node server.js --window
```

Without Git, use the *Code* button and then *Download ZIP* on the repository page, unpack the archive and run the third command in the unpacked folder.

The command starts a local server at `http://localhost:4750` and opens the app in the browser. You see a sheet of paper above a typewriter platen. After the first few words, a file with your text appears in the `texts/` folder next to the code.

The interface, the command-line options and the settings file are in English. File names and comments in the code are in Polish, because the app began as the author's private tool.

### Installing with an AI assistant

You can simply hand this repository to your AI assistant, and it is quite a good way to install the app. An assistant that can run commands on your computer (Claude Code, Codex or Gemini CLI, for example) does the whole job. A chat without that access (ChatGPT, Claude or Gemini in the browser) leads you through the steps; if it cannot open the repository address, paste this page into it. The prompt for the assistant:

```text
Install the Typewriting Simulator app on this computer from the repository
https://github.com/martinmajsawicki/typewriting-simulator. Read README.md
first. Check that Node.js 18 or newer is installed, get the repository,
run "node server.js --window" and confirm that http://localhost:4750 shows
a sheet of paper. On macOS, also build the app icon with
tools/build-app.sh. Then ask me which folder I keep my writing in
and put it into config.json. Finally, tell me how to start the app
next time.
```

### An app icon on macOS

```bash
tools/build-app.sh
```

This builds `~/Applications/Typewriting Simulator.app` with its own icon. You open it from Spotlight or Launchpad and can drag it to the Dock. The server then starts in the background, without a terminal window, and a folder dropped on the icon opens a new sheet in that folder.

### Your own folders

Out of the box the app creates nothing outside its own folder and writes to `texts/`. To write into your own folders, open *Settings* and press *Change…* under *Root folder*. On a Mac this opens the system folder chooser; on other systems you type the full path of the folder. The root folder is the one inside which you pick project folders, for example `~/Documents`, and the app never writes outside it. Texts that belong to no project go to the drawer, a folder named `Typewriting Simulator` inside the root folder.

The app keeps this choice in `config.json` in its own folder. You can also write that file by hand: copy `config.example.json` to `config.json` and put in your paths. A path may be absolute, relative to the app folder, or start with `~/` for your home folder.

- `root` is the root folder.
- `textsFolder` is the drawer for texts that belong to no project. It must lie inside the root folder.
- `browser` is the program the app opens in, for example `"Safari"`. Leave it empty for the system default.
- `port` is the port of the local server.

## Your first sheet

1. Start typing. The control bar and the mouse pointer disappear, and the browser goes full screen. Esc returns to the window.
2. Strike a mistake out with Backspace. The character stays on the sheet with an x over it, as on a typewriter.
3. Seven characters before the end of a line the bell rings. Finish the word or break it with a hyphen, and press Enter to return the carriage.
4. Move the mouse to bring the control bar back. It holds your texts, a new sheet, the folder, the *Classic* and *Modern* switch, the clean copy and the settings.
5. When you finish, *Clean copy* puts the text on the clipboard without the struck-out fragments, with the lines joined back into paragraphs.

![The same sheet with the control bar above it: dark convex keys on enamel, the selected mode as the one red key](docs/screenshot-bar-en.jpg)

## Documentation

- [`docs/GUIDE.md`](docs/GUIDE.md): how to use the app: the modes, folders and files, settings, printing and the protection of your text.
- [`docs/KROJE.md`](docs/KROJE.md): the typefaces, Coslinum 52 and how to add another one (in English and in Polish).
- [`docs/BUDOWA.md`](docs/BUDOWA.md): the files the app consists of, how to test it and what can be tuned (in Polish, like the comments in the code).
- [`tools/kroj/POCHODZENIE.md`](tools/kroj/POCHODZENIE.md): the record of how Coslinum 52 was made, with sources, dates and checksums (in Polish).
- [`public/look/ZRODLO.md`](public/look/ZRODLO.md) and [`public/sounds/ZRODLO.md`](public/sounds/ZRODLO.md): sources and licences of the look and of the sound (in Polish).

## Licences

- **Code:** MIT, see `LICENSE`.
- **Coslinum 52 and Special Elite typefaces:** Apache 2.0. The licence texts and the notice lie next to the font files in `public/look/`. Five glyphs of Coslinum 52 (`? ! & @ $`) are adapted from Special Elite by Brian J. Bonislawsky (Astigmatic).
- **Olivetti Lettera 22 typeface:** it also looks very good on the sheet, and we recommend it for private use. Its author, Tomasz Skowroński, offers it free for personal use only, so the file is not part of this repository. `docs/KROJE.md` says how to add it.
- **Sound:** a recording of an Olivetti Lettera 22 by keithpeter on Freesound, CC0.
- **Paper:** “Paper 001” from ambientCG, CC0.
- **Platen:** an adaptation of the photo “Particolare Olivetti Lettera 22” by Pava on Wikimedia Commons, CC BY-SA 3.0 IT. The file `public/look/walek.png` is under the same licence.
- **Icon:** the app's own drawing, a red typewriter key with the letter T, made by `tools/look/ikona.py` from plain shapes and covered by the licence of the code.

The app was built with Claude Code, following the author's idea and direction.

Made by Marcin Sawicki. [Follow me on LinkedIn](https://www.linkedin.com/in/msawicki/).
