# Cami IDE Extensions

Declarative extensions for [Cami IDE](https://github.com/lyskael-sudo/cami-IDE).
The catalogue contains JSON manifests and lightweight SVG icons only: Cami never
evaluates extension JavaScript, Node.js, shell, HTML, or CSS code.

## Install

In Cami, open the **Extensions** activity, choose **Catalogue**, then install an
extension. To install from a checkout or downloaded file, use **Installer un
manifeste local** and select that extension's `manifest.json`.

## Catalogue (90 extensions)

- **25 Monaco themes** (Catppuccin, Nord, Gruvbox, One Dark/Light, Tokyo Night,
  Solarized, Rosé Pine, Dracula, Obsidian, High Contrast, and more).
- **35 language configurations** (Python, Bash/Shell, C, C++, Rust, Go,
  TypeScript, JavaScript, SQL, Dockerfile, TOML, YAML, INI, Makefile, CMake,
  Nix, Lua, Zig, Kotlin, Swift, Dart, Elixir, Haskell, Ruby, PHP, GraphQL,
  Prisma, HCL/Terraform, Nginx, HTML, CSS, Markdown, JSON, Gleam, and Typst).
- **20 productivity packs** with navigation commands and plain-text reference
  panels (Git, Regex, HTTP codes, Linux CLI, Python, C++ pointers, Docker, SQL,
  JSON/YAML, workspace trust, Markdown, shortcuts, debugging, tasks, terminal,
  search, branching, code review, and API references).
- **10 Gole/workflow packs** for Gole approvals, sessions, tools/MCP, prompts,
  terminal, debugging, tasks, search, and settings/trust workflows.

Each extension lives in `extensions/<id>/` with:

```text
manifest.json
icon.svg
```

`registry.json` at the repository root lists all 90 entries with the exact
SHA-256 of each manifest's UTF-8 bytes.

Language contributions provide basic syntax highlighting, comments, and bracket
pairs. They do not install language servers, formatters, or debuggers.

## Generate and validate

```sh
node scripts/generate-catalog.mjs
node scripts/validate-catalog.mjs
```

The generator deterministically writes the 90 extension folders, icons, manifests,
and `registry.json`. The validator checks the entry count, unique IDs, manifest
schema, allowed command actions, menu references, plain-text panels, theme bases,
extension/language patterns, file contents, 64x64 icons without scripts or
external references, and every SHA-256. It also enforces the 25/35/20/10
distribution.

## Publish an extension

1. Add `extensions/<extension-id>/manifest.json` and `icon.svg`.
2. Keep the manifest within the declarative schema documented in
   [Cami's extension guide](https://github.com/lyskael-sudo/cami-IDE/blob/main/EXTENSIONS.md).
3. Calculate the exact manifest SHA-256:

   ```sh
   sha256sum extensions/<extension-id>/manifest.json
   ```

4. Add an entry to `registry.json` using that hash and the matching semantic
   version and path.
5. Run `node scripts/validate-catalog.mjs`.
6. Test installation in Cami and submit a pull request.

Catalogue paths must use `extensions/<id>/manifest.json`. A hash mismatch,
unsupported contribution, invalid version, or unlisted command action makes
the extension fail validation.

## Cami compatibility notes

- Cami's parser accepts theme bases `vs` and `vs-dark` only. It rejects
  `hc-black`, so no theme in this catalogue uses that base. Add `hc-black`
  support to Cami before publishing such a theme.
- Cami's language extension pattern requires a leading dot and a bounded length.
  Classic extensionless filenames such as `Dockerfile`, `Makefile`,
  `CMakeLists.txt`, and `nginx.conf` are covered by common dotted variants
  (`.dockerfile`, `.mk`/`.mak`/`.make`, `.cmake`/`.cmake.in`, `.nginx`/`.conf`);
  aliases mention the familiar names.
- Extensions are declarative: no JavaScript or other executable extension code
  is included.

## Security

Extensions are declarative and do not execute code. Commands map to a fixed
allowlist of Cami navigation actions. Panels render plain text; themes accept
hex colors; languages accept bounded language metadata. The catalogue's SHA-256
hash detects content mismatch but is not a publisher signature. Only install
extensions from publishers you trust.