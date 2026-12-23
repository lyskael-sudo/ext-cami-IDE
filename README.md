# Cami IDE Extensions

Declarative extensions for [Cami IDE](https://github.com/lyskael-sudo/cami-IDE).
The catalogue contains JSON manifests and lightweight SVG icons only: Cami never
evaluates extension JavaScript, Node.js, shell, HTML, or CSS code.

## Install

In Cami, open the **Extensions** activity, choose **Catalogue**, then install an
extension. To install from a checkout or downloaded file, use **Installer un
manifeste local** and select that extension's `manifest.json`.

## Catalogue (46 extensions)

- **8 Monaco themes**: Nord, Catppuccin Mocha, Tokyo Night, Gruvbox Dark,
  Monokai, Solarized Light, One Light, and High Contrast.
- **35 language configurations**: Python, Bash/Shell, C, C++, Rust, Go,
  TypeScript, JavaScript, SQL, Dockerfile, TOML, YAML, INI, Makefile, CMake,
  Nix, Lua, Zig, Kotlin, Swift, Dart, Elixir, Haskell, Ruby, PHP, GraphQL,
  Prisma, HCL/Terraform, Nginx, HTML, CSS, Markdown, JSON, Gleam, and Typst.
- **3 productivity packs**: Cami Workbench for navigation, Keyboard Shortcuts
  for platform-specific shortcuts, and Git Cheat Sheet for common Git commands.

Each extension lives in `extensions/<id>/` with:

```text
manifest.json
icon.svg
```

`registry.json` at the repository root lists all 46 entries with the exact
SHA-256 of each manifest's UTF-8 bytes.

Language contributions provide basic syntax highlighting, comments, and bracket
pairs. They do not install language servers, formatters, or debuggers.

## Generate and validate

```sh
node scripts/build-icons-and-catalog.mjs
node scripts/validate-catalog.mjs
```

The build script rebuilds the curated 46-entry registry and regenerates icons.
It uses `simple-icons` when available and falls back to distinct monogram or
theme-palette badges otherwise. It recalculates the SHA-256 of every manifest.
The validator checks the entry count, unique IDs, manifest schema, allowed
command actions, menu references, plain-text panels, theme bases,
extension/language patterns, file contents, 64x64 icons without scripts or
external references, icon distinctness, and every SHA-256. It enforces the
8/35/3 distribution and rejects Gole/workflow entries.

## Publish an extension

1. Add `extensions/<extension-id>/manifest.json` and `icon.svg`.
2. Keep the manifest within the declarative schema documented in
   [Cami's extension guide](https://github.com/lyskael-sudo/cami-IDE/blob/main/EXTENSIONS.md).
3. Add the extension ID to `KEEP` in
   `scripts/build-icons-and-catalog.mjs`.
4. Run `node scripts/build-icons-and-catalog.mjs` and
   `node scripts/validate-catalog.mjs`.
5. Test installation in Cami and submit a pull request.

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