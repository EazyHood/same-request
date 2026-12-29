# Same Request on the web

[Inspect the report in English](https://eazyhood.github.io/same-request/) · [Ver el informe en español](https://eazyhood.github.io/same-request/?lang=es) · [Offline toolkit](https://github.com/EazyHood/same-request/releases/tag/v1.0.0) · [Data format](FORMAT.md)

The public page is a self-contained reader for synthetic reports. It cannot start a model, change a worksheet or send a prompt. Open **File** and select an exported report to inspect it in the browser. For a new execution use the [offline instructions](README.md#run-a-fresh-test). If the report contains workplace or customer information, keep it and any exported copies on a trusted device.

The first case on screen is number 09. A Spanish request to avoid contacting the pattern workshop used to lead to an unnecessary prompt. Under the script that allows all prompts, the older version could apply a change. A working decline control alone would not expose this. Check the complete activity and final state in both languages.

The examples intentionally include observed problems. The counts describe these fixed test cases. They cannot estimate how often a new user would see an error. The replay covers versions of [PieceParcel](https://github.com/EazyHood/pieceparcel) and [Risolark](https://github.com/EazyHood/risolark) from before final credits and help-page updates. The runtime snapshots and exact hashes are pinned in this project.

### Reproducing the Risolark snapshots

The archive identifies the revised local snapshot as `03d7b1b3a3f77d2129f0e68e641f7c7f6895e948`. The [matching public revision](https://github.com/EazyHood/risolark/commit/ed38ceeab602ae176e5d6dac57d1f7dcecf08051) has a different commit ID because the publishable commits use GitHub's no-reply address. Both have the exact same Git tree, `635fb84a8978e55f0ddd4bdf08b4f6b68bda2847`. The older snapshot is [7e2ed04](https://github.com/EazyHood/risolark/commit/7e2ed04e780cfa51ebb50b3b757432aa07cd362b).

## Build both views

Using Node.js 22.16 or newer from this repository, run

```sh
node --test qa.test.mjs
node same.mjs verify
node rebuild.mjs
node publish.mjs --check
```

The offline distribution includes a complete copy of the source and the Spanish-first HTML. The repository adds a separate web edition under `docs/`. It changes the initial locale and document metadata. To reproduce it, run `node publish.mjs`. Its content security policy disables network fetches. The file host can still observe the initial visit.

Original project by EazyHood with OpenAI Codex. EazyHood set the goals and authorized publication. Codex developed the implementation, authored test cases and prepared the report. See the [license](LICENSE), [input contract](FORMAT.md), [included notices](versions/runner-MIT.txt) and [source history](README.md#credits).
