# Harsh's Portfolio

My portfolio, built like a small Mac desktop. Inside it is an AI version of me that answers questions about my work. It only uses facts from my resume, and it says so when something isn't there.

**Live site: [kumar-harsh-raj.vercel.app](https://kumar-harsh-raj.vercel.app)**

![The desktop with Finder open](docs/desktop.jpg)

## What it does

- **Ask Me.** Chat with my AI. Answers appear while they are written, and follow-up questions such as "Which one was the hardest?" work. You can stop an answer, copy it, or clear the chat.
- **Job match.** Paste a job description to get a score, what fits, what is missing, and whether an interview makes sense.
- **Finder.** My experience, projects, skills and education as files, with search, tags and previews.
- **Terminal.** Real commands on the same files: `ls`, `cd`, `cat`, `grep`, `tree`, `open` and more. Names work on their own too: type `Backend`, `Kafka` or `RAG Engine`. `ask why should I hire you?` asks the AI. Nothing typed there reaches your computer.
- **Browser, Gallery and Contact.** My links and repositories, the system design of each project, and ways to reach me.

| Ask Me | Job match |
| --- | --- |
| ![The AI remembers what was asked before](docs/ask.jpg) | ![A job description checked against my resume](docs/match.jpg) |
| **Terminal** | **Gallery** |
| ![Typing Backend lists my backend skills](docs/terminal.jpg) | ![System designs of my projects](docs/gallery.jpg) |

On a phone it is the same desktop, laid out for a small screen and for fingers. A window fills the space above the dock, the Terminal has buttons for its commands, and going back closes the window in front instead of leaving the site.

| Home | A project | Ask Me |
| --- | --- | --- |
| <img src="docs/phone.jpg" alt="The desktop on a phone" width="240"> | <img src="docs/phone-project.jpg" alt="A project in Finder on a phone" width="240"> | <img src="docs/phone-ask.jpg" alt="The chat on a phone" width="240"> |

## How it works

```mermaid
flowchart LR
    V([Visitor]) --> S["Site<br/>React on Vercel"]
    S -->|question or job description| A["API<br/>FastAPI on Render"]
    A -->|rules, resume facts, chat so far| G["Groq<br/>language model"]
    G -->|answer, word by word| A
    P[("profile.json")] --> S
    P --> A
```

- **One source of facts.** [`backend/app/profile.json`](backend/app/profile.json) feeds both the site and the AI, so they never disagree.
- **The key stays on the server.** The browser only talks to my own API.
- **Honest answers.** The AI may only restate what is in the profile. Skills in a question are looked up in code first, so it knows whether a project really shows them.
- **The score is counted in code.** The model lists what the job asks for. The server checks each point against the profile and works out the score. Must-haves count double.
- **Three models take turns.** When one reaches its free limit, the next one answers.

## Built with

| Part | Tools |
| --- | --- |
| Site | React 19, TypeScript, Vite, Tailwind CSS |
| API | Python, FastAPI, Pydantic, Groq |
| Tests | Vitest, pytest |
| Hosting | Vercel for the site, Render for the API |

## Run it on your computer

You need Python 3.11 or newer, Node 22 or newer, and a free key from [console.groq.com/keys](https://console.groq.com/keys).

**1. The API**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Mac and Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env          # Mac and Linux: cp .env.example .env
```

Open `backend/.env`, paste the key after `GROQ_API_KEY=`, then start it:

```bash
uvicorn app.main:app --port 8000
```

**2. The site**, in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Settings

| Name | Where | What it is |
| --- | --- | --- |
| `GROQ_API_KEY` | API | Your Groq key. The only one you need on your computer |
| `ALLOWED_ORIGINS` | API | The address of the site that may use the API. Default: `http://localhost:5173` |
| `GROQ_MODELS` | API | Models to try, in order, separated by commas |
| `RATE_LIMIT_PER_MINUTE` | API | Questions one visitor may ask in a minute. Default: 20 |
| `VITE_API_URL` | Site | The address of the API. Only needed online |

## API

| Request | Body | Answer |
| --- | --- | --- |
| `GET /api/health` | | Whether the API is awake and has a key |
| `POST /api/chat` | `{"message": "...", "history": []}` | The answer as plain text, while it is written |
| `POST /api/match` | `{"job_description": "..."}` | Score, verdict, strengths and each requirement as JSON |

## Tests

```bash
cd backend && python -m pytest            # API, without using the key
cd frontend && npm test                   # site and Terminal
cd backend && python tests/live_check.py  # asks the real AI a few questions, uses the key
```

## Put it online

1. Push this folder to a GitHub repository.
2. **API:** on [Render](https://dashboard.render.com), choose New, then Blueprint, and pick the repository. `render.yaml` sets everything up. It asks for two values:
   - `GROQ_API_KEY`: your key
   - `ALLOWED_ORIGINS`: the address of your site, for example `https://your-site.vercel.app`
3. **Site:** on [Vercel](https://vercel.com/new), import the same repository and keep the root folder as it is. `vercel.json` does the rest. Add one environment variable before you deploy:
   - `VITE_API_URL`: the address Render gave you, for example `https://your-api.onrender.com`
4. If Vercel gives you a different address than the one from step 2, change `ALLOWED_ORIGINS` on Render.

Good to know about the free plans:

- Render puts the API to sleep after 15 minutes without visitors. The site wakes it up as soon as someone opens it, but the first answer can take up to a minute.
- A free Groq key allows 100 requests a day and 8,000 tokens a minute for each model. With three models that is about 300 answers a day and 8 a minute, for all visitors together.

## Project structure

```
backend/
  app/profile.json    everything the AI knows about me
  app/profile.py      checks the profile when the API starts
  app/ai.py           the AI's rules, the Groq calls and the job score
  app/skills.py       finds the skills named in a question
  app/main.py         the API
  tests/
frontend/
  src/apps/           the desktop, and one file for each window
  src/shell/          the Terminal's commands
  src/lib/            profile, files, chat, windows, phone screens
  src/ui/             shared parts, icons and diagrams
  public/             resume, wallpaper, icons
  tests/
docs/                 screenshots
render.yaml           settings for Render
vercel.json           settings for Vercel
```

## Change the content

| What | Where |
| --- | --- |
| Facts, projects, skills, links | `backend/app/profile.json` |
| Resume | `frontend/public/Resume.pdf` |
| System design drawings | `frontend/src/ui/diagrams.ts` |
| The AI's rules | `backend/app/ai.py` |

## Credits

The desktop layout is modelled on [Saurabh Kushwaha's portfolio](https://saurabh-kushwaha.vercel.app/). The wallpaper, icons and logo were drawn for this site. Fonts: Inter, Aubrey, Lacquer and DejaVu Sans Mono.
