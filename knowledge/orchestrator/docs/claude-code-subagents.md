# Claude Code Subagents
Sources: https://code.claude.com/docs/en/sub-agents · https://code.claude.com/docs/en/skills

- Subagents are Markdown files with YAML frontmatter in `.claude/agents/`; each runs in its own context with its own model and tools.
- Several subagents can be launched in one message and run in parallel; the main session collects their results.
- New agent files are loaded when a session starts.
- Skills are folders with `SKILL.md` in `.claude/skills/`; agents preload them with the `skills:` field.
- Hand-offs: the orchestrator passes each expert's report and files to the next; experts never call each other.
