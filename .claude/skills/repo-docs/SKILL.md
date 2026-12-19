---
name: repo-docs
description: Write, update and check the Primary Labs repo's own docs (AGENTS.md, DESIGN.md, each lab's README and clip list, tools/voice/README.md, the skills' SKILL.md files). Use after changing a lab's behavior, files, commands, standards or spoken lines; when adding a lab; when writing or editing any of these files; or when asked to check, lint or tidy the docs. Its scripts list the docs a change touches (affected_docs) and check wording (check_prose), paths, file lists, commands and code names (check_refs), standards (check_standards) and generated clip lists (check_generated). Not for Claude Docs documents, and not for making voice clips (use the voice skill).
---

# Repo docs

Run the scripts from the repo root.

```sh
S=.claude/skills/repo-docs/scripts
node $S/affected_docs.js              # docs to read for uncommitted changes (or --since <rev>, or name files)
node $S/check_all.js                  # all four checks below
node $S/check_prose.js [path ...]     # wording, in the docs and the pages' text
node $S/check_refs.js [path ...]      # paths, file lists, scripts and flags, code names
node $S/check_standards.js [lab ...]  # each lab names the same standards everywhere
node $S/check_generated.js [lab ...]  # generated clip lists match the lab's lines
node --test $S/test/                  # the scripts' own tests
```

`affected_docs.js` prints a list and exits 0. The checks print `file:line: message` and exit 1 when
something needs fixing. Given a path or lab that matches nothing they check, they say so and exit 2.

## After a change

1. Run `affected_docs.js`. For each changed file it lists the nearest README (or SKILL.md, or
   AGENTS.md at the root) and every doc that names the file.
2. Read those sections next to the code and fix what is no longer true: behavior, file lists,
   commands, standards, numbers. The scripts can't tell whether a description is still right.
3. If spoken lines changed, run `node tools/list-phrases.js --readme` in each lab that has
   `tools/list-phrases.js`.
4. Run `check_all.js` and fix every finding.

## Which doc says what

| Doc | Holds | Changes when |
| --- | --- | --- |
| `AGENTS.md` | rules for the whole repo, layout, commands | a lab, top-level folder, rule or test command is added |
| `DESIGN.md` | the design language and shared classes | `assets/primary-labs.css` or a design rule changes |
| `labs/<lab>/README.md` | standards, how it plays, running, editing, audio, tests, files | the lab's behavior, files, commands or standards change |
| `labs/<lab>/assets/audio/README.md` | the clip list | lines change (generated, except Letter Chains) |
| `tools/voice/README.md` | why clips are made and checked the way they are | the voice tool changes |
| `.claude/skills/*/SKILL.md` | steps for agents | the steps change |
| `assets/fonts/README.md` | the font's license | the font changes |

Add to the doc that owns a topic rather than starting a new one, and don't create a doc unless the
owner asks. Plans, specs and ideas go in `notes/` (git-ignored), never in the repo.

## Docs for a new lab

AGENTS.md has the full list of steps. Write the docs this way:

- Give the README the usual sections: standards, How it plays (What's inside in Letter Chains),
  Running it, editing content, audio or voice, Tests, Files.
- Name the standards in four places: README bullets written `- **1RF3c**: wording` (quoted from the
  NYS document), the page's `<meta name="description">` ending "Aligned to NYS Next Generation ELA
  1RF3c and 1R1.", the home page's `lab-meta` line ("Grade 1 · Reading · NYS 1RF3c, 1R1"), and the
  Standards section of the page's teacher notes.
- A standard the lab touches but doesn't claim goes in a sentence ("Not claimed: **1RF2a** ..."),
  never in a bullet.
- Other docs list the labs by name, mostly the voice skill and `tools/voice/README.md`. Search the
  docs and skills for an existing lab's name, folder and voice script (`Story Puzzles`,
  `story-puzzles`, `story_puzzles`) and add the new lab to every list meant to cover all labs.
- `check_standards.js` compares the four standards places. `check_refs.js` checks the README's paths
  and file list, and that AGENTS.md's Layout, namespaces and test command include the lab (a lab
  left out of the test command has its tests skipped). `check_generated.js` checks a generated clip
  list. No check catches a list of labs that leaves one out.

## How these docs are written

- Short, plain sentences, for teachers and the owner. Say what a thing does, specifically. No filler,
  marketing words, em dashes or emoji. `check_prose.js` catches the common ones; reread for the rest.
- Sentence-case headings. A table for parts and what kids do with them; bullets only for real lists.
- Lab names as the home page writes them: Letter Chains, though its folder is `letter-chaining`.
- Put paths, commands, flags and code names in backticks, so `check_refs.js` can check them. A lab's
  docs write paths from the lab folder (`js/data.js`, or up to the root with `../../`); AGENTS.md
  and the skills write them from the repo root.
- A file list is a fenced block of `path   what it is` lines. A long description may wrap onto an
  indented next line, and a root file with no folder (`CNAME`) counts as a path; any other line in
  the block is reported. A folder listed file by file must list every code file and subfolder in
  it; otherwise list the folder alone. `tools/   build-audio.js, list-phrases.js` lists those two
  files.
- Reasons go in READMEs and steps in skills, as `tools/voice/README.md` and the voice skill split them.

## When a check is wrong

Fix the doc when the finding is right. When it isn't, add the exception to the script's list, with
the reason in a comment, and a test if the check's logic changed:

- a file the docs name on purpose that isn't in the repo (a run folder file, a model name):
  `OUTSIDE` or `OUTSIDE_PREFIXES` in `scripts/lib/refs_paths.js`;
- a name a heading may capitalize: `PROPER` in `scripts/lib/prose_rules.js`.

Never loosen a rule to make one doc pass. The checks don't cover links in pages (`test/site.test.js`
covers those). Name checks scan tokens, including comments, strings and tests; a namespaced
member only has to appear somewhere in that namespace's source files. They do not establish member
ownership, nesting or runtime availability. A flag named on its own, outside a command, passes
when any script in `tools/` or a lab's `tools/` contains its quoted name, or when a stylesheet
defines it as a custom property or a class modifier;
argument parsing and which script it belongs to aren't established. Command checks use the same
quoted-name heuristic within the named script and its local imports. A dotted name is checked only
when it starts with a lab namespace, the shared `LabSound` set in `assets/`, or a voice tool module (`SB.Blend`, `engine.KBPS`); one with any other prefix, such as
`Art.piece()`, isn't.
