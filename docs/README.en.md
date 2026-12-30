# Documentation Directory

[简体中文](./README.md) | English

`docs/` contains only human-readable documentation (Markdown, images, and similar assets). It does not store the interactive demo site, sample apps, or any runnable code.

- Documentation / demo site (GitHub Pages deployment source): `demo/`, built to `demo/dist`
- Build and deployment workflows: root `.github/workflows/pages.yml`, `.github/workflows/ci.yml`, and `.cnb.yml`

CI publishes the site from `demo/dist`; do not move demo code back into `docs/`.
