# How to Install Ollama on a Mac

To install Ollama on a Mac, download the Mac app from ollama.com, or install Ollama with Homebrew. Open the app, then use Terminal to pull a model, run it, and check that the local server answers. If you searched how to install Ollama on Mac, that is the whole path. I checked the Mac requirements on 1 January 2027. Ollama asks for macOS Sonoma (v14) or newer.

By Noaman Khalil · January 1, 2027

## Key points

- Most people install the Mac app from ollama.com. Homebrew is there if that is how you already install tools.

- Once the app is open, Terminal is enough to pull a model and start a chat.

- If `curl http://localhost:11434` prints `Ollama is running`, the server is up.

- Wiggle can talk to a local model you already run through Ollama. A question sent with your own Claude or OpenAI key goes to that provider.

## What Ollama needs on a Mac

I checked this on 1 January 2027 on Ollama's macOS docs (https://docs.ollama.com/macos) and in the GitHub file docs/macos.mdx (https://github.com/ollama/ollama/blob/main/docs/macos.mdx). Both pages listed:

- macOS Sonoma (v14) or newer
- Apple M series, with CPU and GPU support, or x86, with CPU only

You also need disk space for models. Those docs say models can be tens to hundreds of GB. The size of any one model belongs on its library page, so I am leaving those figures off this guide.

The Homebrew cask for the Mac app, ollama-app, listed macOS 14 or newer on formulae.brew.sh (https://formulae.brew.sh/cask/ollama-app) the same day.

## Download the Mac app from ollama.com

Start at the Mac download page (https://ollama.com/download/mac). On 1 January 2027 the macOS tab showed a Terminal line and a Download manually link.

The Terminal line was:

`curl -fsSL https://ollama.com/install.sh | sh`

Download manually goes to https://ollama.com/download/Ollama.dmg. Ollama's GitHub README pointed at that same disk image.

The macOS docs call the disk image the preferred install. Mount it, then drag Ollama into Applications. On first start, if `ollama` is missing from your PATH, the app asks permission to create a link in `/usr/local/bin`. If you keep the app outside Applications, the docs say to decline "Move to Applications?" and keep `Ollama.app/Contents/Resources/ollama`, or a link to it, on your PATH.

After that, the Ollama Mac install is the app sitting in Applications. The next jobs are a first run, then a model.

## Ollama install Mac with Homebrew

Homebrew ships two Ollama packages. I checked both on 1 January 2027.

The Mac app is the cask:

`brew install --cask ollama-app`

That page listed version 0.40.26, marked the cask as auto-updating, and put Ollama.app in Applications. It also linked the `ollama` binary. Homebrew listed `ollama` as a former name for this cask.

The command-line formula is:

`brew install ollama`

formulae.brew.sh/formula/ollama listed version 0.40.26 and Apple silicon bottles for Sequoia, Tahoe, and Golden Gate. After the formula install, that page listed:

`brew services start ollama`

or, to run the server in the current Terminal window:

`ollama serve`

Install the app or the formula. Both give you the `ollama` command, so one copy is enough.

## First run

Open Ollama from Applications. The quickstart (https://docs.ollama.com/quickstart) also says you can type `ollama` in Terminal and follow the setup prompts. Sign in if you want cloud models, or choose a local model.

A local model runs on the Mac. Cloud models run on Ollama's servers. The download page, checked on 1 January 2027, said a cloud model name ends in `:cloud`, and that cloud models need usage credits or a paid plan.

## Pull and run a first model in Terminal

Ollama's README and the Gemma 4 library page both use `gemma4` as the first example. An Ollama install Mac Terminal session starts with the pull:

`ollama pull gemma4`

That downloads the model. Then:

`ollama run gemma4`

The quickstart also shows `ollama run gemma4:e2b`. If the model is missing, Ollama downloads it and starts a chat. Type `/bye` to leave.

Any other name from the library (https://ollama.com/library) works the same way. `ollama list` shows what you already pulled. `ollama ls` is the short form of that command.

I checked those command names on 1 January 2027 in Ollama's CLI reference and in Ollama 0.40.26.

## How to check Ollama is running

Look for Ollama in the menu bar. The local FAQ calls that the menubar item.

`ollama --version` asks the server for its version. When the server is up, it prints the version. I ran that against 0.40.26 on 1 January 2027.

`curl http://localhost:11434`

A running server answers `Ollama is running`. I checked that reply the same day.

`ollama ps` lists models currently loaded in memory. An empty table is normal if you have not started a chat yet.

If a command says it could not connect, open the Ollama app, or run `ollama serve`, then try again.

## A GUI on top of Ollama

Ollama's Mac app can download a model and chat with it. Ollama's blog (https://ollama.com/blog/new-app) said that in a post dated 30 July 2025. The post was still up on 1 January 2027.

A GUI on top of Ollama changes where you type. You ask in a window, or at the cursor, and Terminal stays closed. Wiggle is a Mac assistant that appears at the cursor. Shake the mouse and it opens where you already are. You pick Chat, Screenshot, Voice, or Workflow. A local model through Ollama can answer. You still install Ollama and pull the model yourself. Wiggle connects to a local model you already run. An Ollama App for Mac That Answers at Your Cursor (/blog/ollama-mac-app/) is the longer page for that.

On a Mac that has Apple Intelligence, that model also runs on the Mac. A question sent with your own Claude or OpenAI key goes to that provider. Which model answers (/blog/which-model/) covers the split.

Wiggle is in early access. There is no Wiggle account and no analytics in the app. This site does not take payment and does not list a price. Write to hello@jabble.si if you want the app.

## Questions

How do I install Ollama on a Mac? Download the Mac app from ollama.com, or install it with Homebrew. Then open the app and pull a model in Terminal.

Can I do an Ollama install Mac brew? Yes. `brew install --cask ollama-app` installs the Mac app. `brew install ollama` installs the command-line formula. I checked both on formulae.brew.sh on 1 January 2027.

How do I run Ollama in Terminal on a Mac? After Ollama is installed, run `ollama pull` with a model name, then `ollama run` with the same name. Type `/bye` to leave the chat.

How do I know Ollama is running? Look for the menu bar item, run `ollama --version`, or run `curl http://localhost:11434`. A running server answers with Ollama is running.

Does a local Ollama model stay on the Mac? A local model through Ollama stays on the machine. A cloud model runs on Ollama's servers. A question you send with your own Claude or OpenAI key goes to that provider.

Does Wiggle install Ollama? You install Ollama and pull the model. Wiggle connects to a local model you already run.
