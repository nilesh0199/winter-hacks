# Contributing to Secret Santa, Sorted

Repository: [`nilesh0199/winter-hacks`](https://github.com/nilesh0199/winter-hacks)

Please follow this fork-and-PR workflow in order so team collaboration stays clean and free of merge conflicts or attribution issues.

---

## Stage 1 — Set Up

1. **Send your details to the repository owner first**: share your GitHub username and GitHub-associated email address so collaborators can be tracked cleanly.
2. **Fork the repository**: open `github.com/nilesh0199/winter-hacks` and click **Fork → Create fork**. Work on your fork — never push directly to the owner's original repository.
3. **Discuss before implementing**: agree with the team on the feature, fix, affected files, and scope before writing code to avoid duplicate work.
4. **Clone your fork & configure Git identity**:

   ```bash
   git clone https://github.com/<your-username>/winter-hacks.git
   cd winter-hacks
   git config user.name "<Your GitHub Username>"
   git config user.email "<Your GitHub Email>"
   ```

---

## Stage 2 — Build & Test

5. **Create a dedicated feature branch off `main`** (never build features directly on `main`):

   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/your-feature-name
   # Examples: feature/dynamodb-store, fix/mobile-chat-scroll, docs/aws-guide
   ```

6. **Implement cleanly**:
   - Follow [DESIGN.md](DESIGN.md) UI rules and [RULES.md](RULES.md) engineering & security rules.
   - Keep changes scoped to the agreed task; avoid unrelated file edits.
7. **Test locally**:

   ```bash
   npm install
   npm test
   npm run build
   npm run dev
   ```

   Verify both the changed flow and existing flows (create exchange, draw, participant unwrap/chat, dropout repair, 404 page) with zero console errors.

---

## Stage 3 — Sync with Upstream

8. **Add the original repository as `upstream`** (once):

   ```bash
   git remote add upstream https://github.com/nilesh0199/winter-hacks.git
   git remote -v
   ```

9. **Fetch and sync `main`**:

   ```bash
   git fetch upstream
   git checkout main
   git merge upstream/main
   git push origin main
   ```

10. **Update your feature branch**:

    ```bash
    git checkout feature/your-feature-name
    git merge main
    ```

11. **Resolve any merge conflicts carefully**: keep both valid changes, remove all conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`), commit the resolution, and **re-run `npm test && npm run build`**.

---

## Stage 4 — Ship

12. **Final review before committing**:
    - Ensure no secrets, API keys, `.env*`, or `.data/` files are staged.
    - Confirm `npm test` and `npm run build` pass cleanly.
13. **Commit and push to your fork**:

    ```bash
    git status
    git add .
    git commit -m "Add: concise description of your change"
    git push origin feature/your-feature-name
    ```

14. **Open a Pull Request**:
    - On your fork on GitHub, click **Compare & pull request**.
    - Target base repository **`nilesh0199/winter-hacks`** (`main`) from your fork's feature branch.
    - Fill out the PR checklist ([`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md)).
15. **Review & Merge**: Only the repository owner reviews, approves, and merges PRs. Never merge your own PR.

---

## After Your PR Is Merged

Sync your fork before starting your next task:

```bash
git checkout main
git pull upstream main
git push origin main
```
