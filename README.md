# qcdx-deal-szh

在 Windows 上双击根目录的 **一键推送.cmd**，脚本会构建、提交并推送到 `main`，再通过本机 Wrangler 更新 [Cloudflare Pages](https://qcdx-deal-szh.pages.dev/)。每次有新提交推送到 `main`，[GitHub Actions](https://github.com/95189111/qcdx-deal-szh/actions/workflows/github-pages.yml) 也会自动构建并发布到 [GitHub Pages](https://95189111.github.io/qcdx-deal-szh/)。Cloudflare 发布中断后可重新双击，GitHub Pages 可在 Actions 页面重新运行。

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
