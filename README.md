# Cami IDE Extensions

Extensions declaratives for [Cami IDE](https://github.com/lyskael-sudo/cami-IDE).
The catalogue contains JSON manifests only: Cami never evaluates extension JavaScript.

## Install

In Cami, open the **Extensions** activity, choose **Catalogue**, then install an
extension. To install from a checkout or downloaded file, use **Installer un
manifeste local** and select that extension's `manifest.json`.

## Extensions in this catalogue

| Extension | Contents |
| --- | --- |
| `cami-themes` | Nord, Solarized Dark, Monokai, and Tokyo Night editor themes |
| `cami-language-pack` | Basic syntax, comments, and bracket support for Zig, Nix, HCL/Terraform, Gleam, and Typst |
| `cami-workbench` | Useful navigation commands and plain-text reference panels |

Language contributions provide basic syntax highlighting and editor language
configuration. They do not replace full language servers, formatters, or
debuggers.

## Publish an extension

1. Add `extensions/<extension-id>/manifest.json`.
2. Keep the manifest within the declarative schema documented in
   [Cami's extension guide](https://github.com/lyskael-sudo/cami-IDE/blob/main/EXTENSIONS.md).
3. Calculate the exact manifest SHA-256:

   ```sh
   sha256sum extensions/<extension-id>/manifest.json
   ```

4. Add an entry to `registry.json` using that hash and the matching semantic
   version and path.
5. Test installation in Cami and submit a pull request.

Catalogue paths must use `extensions/<id>/manifest.json`. A hash mismatch,
unsupported contribution, invalid version, or unlisted command action makes
the extension fail validation.

## Security

Extensions are declarative and do not execute code. Commands map to a fixed
allowlist of Cami navigation actions. Panels render plain text; themes accept
hex colors; languages accept bounded language metadata. The catalogue's SHA-256
hash detects content mismatch but is not a publisher signature. Only install
extensions from publishers you trust.
