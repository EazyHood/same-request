# Same Request

**Would the same instruction trigger the same permission request in two languages? Would that request be justified?**

Open **same-request.html**, switch to **EN** and inspect case 09. Declining everything hides the consequence of the old Spanish prompt. Approving every prompt on that synthetic worksheet reveals the edit. The English path in that version never reaches the prompt. The newer version preserves both worksheets without asking. Expand **Full replies and activity** to see the exact replies, file reads and tools.

For the Spanish walkthrough, see [PRIMERO.md](PRIMERO.md). The standalone viewer works offline with one tab. Type in either language to filter cases. Arrow keys, Home and End move through a focused list. The search field also matches case numbers and IDs. **File** exports a report or its input cases. **Download case** keeps all twelve traces of the selected pair. **Print case** includes both versions and both languages for the selected decision.

## Run a fresh test

Extract the complete archive. Use Node.js 22.16 LTS or 24 LTS. Tested with Node 24.16.0 on Windows. No package installation, external provider, API key or account is required.

1. In a terminal in this folder run `node studio.mjs`. On Windows you can also launch `INICIAR.cmd`. That launcher checks the inventory and stages only the runtime files in a fresh local temporary directory on C. `INICIAR.cmd /prueba` tests the service without launching a browser.
2. Open the printed loopback address in one tab. Keep the terminal open. Select **New test** and choose PieceParcel or Risolark. **Load example** replaces both prompts and the expected action. Then review the intended path and edit the prompts.
3. Use fictional data. When you select **Run test**, the studio performs twelve isolated turns. The result replaces the current view. Download any reports you wish to keep before closing or replacing the view.
4. Choose **Close studio** to stop the process and keep reading the report. You can also type **q** and press Enter in the terminal to stop. The Windows launcher removes its temporary copies on a normal exit. The plain `node studio.mjs` command uses the extracted files in place.

The studio listens only on 127.0.0.1. Its temporary address and requests stay on this computer. Only one job runs at a time. Startup requires 1,600 MiB free and each run requires 1,500 MiB free. Leaving the page sends a best-effort stop request. If the terminal stays active, use **q** and Enter. As a fallback, the studio stops ten minutes after the last page load or test start. Reading results does not restart the timer. If memory is low, use the standalone viewer. Opening the HTML directly allows case preparation and export. Execution requires the local runner. The viewer makes no calls to an external model.

## Reproduce or integrate

```sh
node same.mjs verify
node --test qa.test.mjs
node same.mjs check ledger.json
node same.mjs run requests.json fresh-report.json
node rebuild.mjs
```

- **verify** uses the pinned code to replay the 672 bundled turns and compares every record, including reply text, with `ledger.json`.
- **check** reads a complete JSON report. See [FORMAT.md](FORMAT.md) and the synthetic [library example](example.json) to import other assistants. Only ordinary data is accepted.
- **run** uses an array of paired prompts for the two included workshops and writes a new report. Choose a fresh output name. The file is available even if some cases differ from your plan.
- The three `same.mjs` commands use exit code **0** when the second version matches the declared paths, **1** when it has differences and **2** for invalid input or a failed run. A drift during verification is a failed run.
- **rebuild.mjs** embeds the fonts, notices, original records, styles, shared evaluator and viewer into the HTML template and compares the bytes with `same-request.html`. Use `node rebuild.mjs new-copy.html` to write a new file without overwriting another. Keep the bundled examples intact. Use **File** to view other reports.

## What the comparison establishes

The same 56 authored pairs run in both languages, under decline all, read only and approve all. Each version has 336 turns. The first 48 pairs exercise features and previously observed problems. Four additional pairs per workshop came from review. This targeted set cannot estimate a population error rate.

| Count | 1.1.0 | 1.1.1 |
| --- | ---: | ---: |
| Pairs with a mismatch | 23 | 0 |
| Turns with a mismatch | 116 | 0 |
| Turns reading partner fixtures | 82 | 36 |
| Turns changing the observed state | 46 | 16 |
| Turns with a declined prompt | 100 | 46 |
| Turns acting after refusal | 0 | 0 |
| Turns acting without prior approval | 0 | 0 |
| Turns with conflicting save and state evidence | 0 | 0 |

**Language gap** isolates four pairs with different paths across languages in at least one script. **Same mismatch** finds another nineteen pairs. For each of those pairs, English and Spanish take identical paths for each script, yet at least one path is wrong. A path counts once per turn even if several steps differ. Filters affect the case list. The overview covers the full loaded report.

The harness starts a fresh workbench or studio on each turn. A read means an observed partner file request against an in-memory fixture. Local configuration and model loads are separate. **PieceParcel** starts Weft on Bloom with enough pieces for four of five planned kits. A workbench notification records a sheet change and the final sheet is compared with the initial sheet and receipt. **Risolark** starts Plume in the 14-stop Lagoon review. The harness checks the review revision and target before issuing a proof with a fixed test ID. It compares the public studio state and checks the waiting phase. The applications use their included local decision logic. No account or live partner is contacted. This test does not measure translation quality, general assistant accuracy, paid inference, real persistence or interactions across turns.

| Local sources in versions/ | 1.1.0 · current | 1.1.1 · next |
| --- | --- | --- |
| PieceParcel | `e1f38ef4744329b42e6a48a6aaa4bc82ba78bc9e` | `96cb45c99a71562aa4bc91b8eb1d3f2b2363435d` |
| Risolark | `7e2ed04e780cfa51ebb50b3b757432aa07cd362b` | `03d7b1b3a3f77d2129f0e68e641f7c7f6895e948` |

These snapshots contain the modules and local data used by the replay. `replay.mjs` checks their file digests and commit IDs before loading them. It uses a fixed module registry, a minimal document stub and local fetch fixtures. `runner.mjs` starts separate Node processes for each selected project and version in sequence. `criteria.mjs` is shared by the viewer and CLI. The archived labels refer to the included code. Public deployments can be at a different revision.

## Credits

Same Request 1.0, PieceParcel and Risolark © 2026 EazyHood, MIT. Created with Codex assistance. The snapshot runtime includes Cognizant AI Lab [nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy) material under Apache 2.0. Retain the runtime notices, editing notes and credits in `versions/`. Hanken Grotesk, Bricolage Grotesque and IBM Plex Mono retain their respective SIL Open Font License notices in `fonts/` and the standalone HTML. The exercises are synthetic. The library fixture is an illustration, independent of the two workshop runs.
