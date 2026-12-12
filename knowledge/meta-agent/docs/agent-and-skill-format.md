# Agent And Skill Format
Sources: https://code.claude.com/docs/en/sub-agents · https://code.claude.com/docs/en/skills

- Agent frontmatter: `name` (kebab-case), `description` (when to use it; the orchestrator routes on this), `model` (opus/sonnet/haiku/inherit), optional `tools`, `skills`.
- Body = the system prompt: job, inputs, outputs, rules, and a "Before you answer" section.
- Skill = `.claude/skills/<name>/SKILL.md` with `name` + `description` frontmatter and focused instructions.
