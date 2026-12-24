# Presage

Press and hold a button: the page shows what will change. Let go, nothing happened. Slide, it's done.

Created by [Hadhami Gharbi](https://hadhamigharbi.dev).

`preview-consequences` is a skill for Claude. It replaces "Are you sure?" with a preview of the real page, in a React or Angular app, with or without Django REST.

![The preview: the turbine stops, the house goes dark](docs/preview.jpg)

## Install

**In the Claude app**, no terminal

1. Download [preview-consequences.zip](https://presage.froisse.workers.dev/preview-consequences.zip).
2. Turn on code execution in Settings, then Capabilities.
3. Open [Plugins](https://claude.ai/plugins), click Add and upload the ZIP.

**In Claude Code**

```
/plugin marketplace add https://presage.froisse.workers.dev/marketplace.json
/plugin install preview-consequences@presage
```

## Use

Open your project, then ask in your own words:

> When I hold Delete, show everything that goes with the tenant.

Claude finds what the action touches, prepares a calculation that saves nothing, then wires up your button.

## Good to know

- React 18+ or Angular 18+. No dependency to install.
- The Django preview runs the action in a transaction, then rolls it back. An email or a payment started directly during the action would really go out: the instructions ask Claude to look for those first.
- Works with mouse, touch and keyboard, and respects reduced motion.
- Tested in Chromium, with React 19, Angular 18, Angular 22 and Django REST. Not tested in Safari or Firefox yet.

## The site

```bash
npm install
npm run build   # into dist/
npm run deploy  # to Cloudflare
```

## License

MIT
