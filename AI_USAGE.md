# AI tools and prompts used

**Tool:** Claude (Anthropic), single working session.

**Prompt (summary):** Provided the full PRD and asked for a complete, fully functional MERN implementation: landing page, employee portal, admin portal, roll-level inventory logic, seed data of 200 products, README.

**How the output was used:**
- Backend schema and the atomic cut logic were reviewed against the PRD rules (no cutting beyond roll length, immediate updates, ledger of all movements).
- Frontend was split into small pages sharing one UI kit to keep the code easy to follow.
- Seed data is generated deterministically (fictional brands and vendors; company name is Motobond Industries throughout).

**To fill in before submission:** note any prompts you changed or added yourself, and what you modified after reading the code.
