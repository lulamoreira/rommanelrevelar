<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Arquitetura do APP REVELAR

- **Pipeline único de renderização (`src/filtro/desenho/desenharQuadro.ts`).** Preview (720×1280), foto (1080×1920 JPEG 0,92) e vídeo (720×1280 MP4) devem chamar a mesma função `desenharQuadro` com espelhamento aplicado apenas na camada do vídeo via transform do canvas — nunca espelhar o canvas com CSS nem usar `ctx.filter`, para garantir fidelidade entre preview e saída no Safari iOS e Android.
- **Isolamento SSR.** O app da câmera é carregado via `ClientOnly` + `React.lazy` em `src/routes/index.tsx`, mantendo `src/filtro/puros/*` isomórfico e testável em Vitest.
- Camera option thumbnails reuse the shared renderer at most twice per second and only for the visible category, keeping previews faithful without competing with the main camera loop.
- Face exclusion uses unsmoothed FACE_OVAL bounds transformed through the video cover crop; validate smoothed word destinations in the shared renderer so transitions cannot cross the face.
- QuickTake owns pointer capture and a 350ms timer, with unconditional stop on release/cancel and capture locked until encoding ends, preventing accidental continued recordings.
- Client screens share a browser-history controller that preserves router state; back actions pop entries, and leaving the camera cancels pending captures to prevent stale results.
- Media saving shares a prebuilt File synchronously from the tap, falls back to a same-tab download, and uses a history-dismissable in-page overlay only on detectable failure; browsers cannot confirm a download was actually saved.
- Permanent camera controls live outside the contain-fit preview; a visit-owned camera stream survives internal screens and kiosk resets, stopping only on page exit or over two minutes hidden outside kiosk mode, to avoid repeated permission prompts.
- Initial effects are validated field by field and merged store > general > code; visit-owned effects/mode/timer survive screen changes, late config never overwrites a customer choice, and kiosk resets use merged defaults plus a fresh roulette.
- Sticker transforms and protected brand zones use normalized 9:16 coordinates; cached alpha-outline rasters enter the shared renderer between frame and word so every output has identical safe composition.
- Optional registrations use direct minimal anonymous INSERT with column grants, database validation and São Paulo-day uniqueness; RLS restricts reads/deletes to verified administrator roles and keeps media entirely local.
- Admin queries use authenticated server functions with 50-row stable pagination, exact counts and 1000-row keyset export batches; role bootstrap uses only the configured verified auth email, never user metadata.
- Public configuration exposes only id/data/update time through column grants; atomic triggers erase legacy identity fields and write author details to private history, preventing public identity leaks even from old clients.
- Client error reporting uses one anonymous, sanitized, visit-scoped budget shared by global listeners and handled errors; campaign boundaries recover child screens while retaining the persistent camera manager.
- QuickTake installs document release/cancel listeners and guards pointer capture/release; recorder failures settle bounded completion promises, avoiding stranded capture locks when a mobile device loses its pointer or encoder.
- In-app detection shares pure UA/touch rules across camera entry, error labels and saving; missing camera APIs and failed in-app retries show browser-exit guidance, while unsupported in-app file sharing always stays in a dismissible overlay instead of navigating to a blob.
- The centered carousel option owns QuickTake through a shared gesture hook; native horizontal scrolling remains enabled and displacement cancels capture, so swipes cannot accidentally record.
- Surprise sequences use cancellable visit-owned combinations and delegate to the existing photo/cabine capture functions with the first countdown already fulfilled, avoiding a second capture pipeline or duplicate timer.
- Pose notices and countdowns share one cancellable scheduler; callers reserve the displayed word before counting, so its hint matches the captured pose and stale timers cannot trigger a photo.

- Grain is a fixed neutral soft-light layer in the shared renderer, independent of effect state; legacy grain configuration is stripped so all capture paths stay consistent.
- Camera retention owns one automatic recovery per foreground/camera return; the manager deduplicates permission requests, retires unusable muted tracks before replacement, and invalidates pending streams on page exit to prevent recovery loops and orphaned cameras.
- Privacy policy text lives verbatim in src/content/politica-privacidade.md and is rendered with {{VAR}} substitution from configuracoes.dados.dados_legais (general config only, never store overrides); the registration card stays hidden until legal data is complete, because no data may be collected without a complete policy.
- In-app policy views use FolhaPolitica overlays instead of navigating to /privacidade so the result and the filled registration form are never lost.
- Desktop (wide + fine hover pointer + zero touch points) renders client routes inside MolduraDesktop, a transformed size container that contains every fixed element and drawer portal; screens size with --app-altura (100dvh outside, 100cqh inside), so phones/tablets and /admin are unchanged.
- The web app is manifest-only (no service worker) to avoid stale cached versions after publishing.
- Fixed filter images (apliques, marca) are bundler imports from src/assets/filtro for hashed 1-year caching; only optional moldura PNGs stay in public/filtro/molduras.
- The face model singleton warms up on idle after the camera mounts (skipped on saveData/2g); a preload failure is cleared so real use retries. Config uses sessionStorage stale-while-revalidate under 10 minutes.
- Version gates preserve saved values; DB owner guard protects changes (versao, app_no_ar, zerar_dados_teste); non-owner saves retain freshly read values.
- "/" picks app or waiting page server-side from `obterEstadoPublico` (only app_no_ar; failure = waiting; no-store); camera code loads only when live or in admin preview.
- app_no_ar is owner-only like versao (trigger + server keeps stored value).
