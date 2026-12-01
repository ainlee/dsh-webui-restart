# @ainlee/dsh-webui-restart

Add a safe **Restart Web UI** button to [DeepSeek Harness](https://github.com/deepseek-ai/DeepSeek-Harness) (DSH).

## Features

- Adds a restart button to the sidebar footer action slot (`sidebar.footer.action`).
- Matches the DSH sidebar footer style: wide mode shows icon + label, rail mode shows icon only.
- Restart action calls the plugin host API and schedules a graceful web UI restart.
- Shows a confirmation overlay before restarting.
- Built-in locale files for `en` and `zh-Hant` / `zh`.
- Linux systemd support via `systemctl --user restart dsh-web.service` when `DSH_WEB_SYSTEMD_SERVICE` is set.

## Installation

Install from the DSH plugin market, or install manually in your DSH profile.

## Development

```bash
cd F:\DevProjects\dsh-restart
# Link into a DSH web profile for local testing
```

The plugin includes:

- `lib/index.js` — host plugin, registers `/dsh-webui-restart/api/*` routes.
- `lib/client.js` — web client module, injects the sidebar footer button.
- `cordis.patch.yml` — bundle patch for the plugin.
- `locale/` — i18n strings.

## Notes

- The restart endpoint is intended for DSH Web UI managed by a listener/supervisor that restarts on graceful exit.
- Use at your own risk and make sure unsaved work is handled before restarting.

## License

[MIT](./LICENSE)
