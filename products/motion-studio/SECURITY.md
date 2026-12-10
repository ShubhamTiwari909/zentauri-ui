# Security policy

## Reporting a problem

Please don't report security problems in public issues or pull requests.

Report them privately through GitHub's **Report a vulnerability** form, under the repository's **Security** tab. Include what you found, how to reproduce it (a `.motionstudio.json` file or the steps that trigger it), and what someone could do with it. The maintainers will reply through the same report.

## Supported versions

Motion Studio hasn't reached 1.0. Fixes go into the latest version on `main`.

## What's in scope

Motion Studio has no backend: the editor runs in the browser and keeps projects on the device. Problems worth reporting include:

- **Exported code** that a project file can make unsafe, for example text or attributes that end up as script in an exported page.
- **Project files** from someone else that make the editor run code, leak data or damage the projects kept on the device when opened.
- **The offline app**, for example a service worker that serves files it shouldn't, or keeps an old version past an update.
- **Dependencies** of the editor or of exported projects with a known vulnerability that affects them.

The GSAP and Motion libraries themselves are maintained by their own projects. Report problems in them to those projects.
