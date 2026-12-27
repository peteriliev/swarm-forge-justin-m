# Wireframes

PNG exports of PDF pages 10 to 40 of the IQOS subscriptions mock. File `p-NN.png` is PDF page NN.
Brand assets are neutral stand-ins (text "IQOS" wordmark, system font, SVG cartons). Colours are stand-ins taken from the wireframes.

## Shell regions (UI-01)

| PNG | Shows | Built as |
|---|---|---|
| `p-10.png` | Journey overview and landing | Landing page: promise, one charcoal full-width call to action, adult notice, in a centred 560 px column |
| `p-17.png` | Shell regions A (header) and B (footer) of IQOS.com | Replaced by the plain subscription shell in `app/ui/shell.tsx`: skip link, `header` (wordmark + product name), one `main#main`, `footer` (adult notice) |

Later slices map the remaining pages (p-11 to p-16, p-18 to p-40) to regions here as they are built.

## Tokens (`app/styles/app.css`)

| Group | Values |
|---|---|
| Colours | `--ink #2b2b33`, `--ink-muted #6e6e76`, `--surface #ffffff`, `--surface-muted #f4f4f4`, `--border #dcdcdc`, `--success #7cb342`, `--warning #e8a33d`, `--danger #e05252` |
| Flavour swatches | `--flavour-amber`, `--flavour-yellow`, `--flavour-turquoise`, `--flavour-auburn` |
| Spacing | `--space-1` to `--space-7` = 4 / 8 / 12 / 16 / 24 / 32 / 48 px |
| Shape and type | `--radius` 2 px, `system-ui` font stack, column `--column` 560 px |

## Components

- `Button` and `ButtonLink` (`app/ui/button.tsx`): full-width, charcoal, uppercase with 0.15em letter-spacing. The source text keeps its case, so accessible names are unchanged.
- `Shell` (`app/ui/shell.tsx`): wraps every page, including the error page. Routes do not render `<main>`.
