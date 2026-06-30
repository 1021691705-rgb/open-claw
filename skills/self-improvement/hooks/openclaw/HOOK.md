---
name: self-improvement
description: "Inject a bootstrap reminder to review and write workspace .learnings files when needed"
metadata: {"openclaw":{"emoji":"🧠","events":["agent:bootstrap"]}}
---

# Self-Improvement Hook

Inject a reminder during `agent:bootstrap` so the agent checks whether new learnings should be written to the current workspace `.learnings/` files.

Enable with:

```bash
openclaw hooks enable self-improvement
```
