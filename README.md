# dotrobin.dev

Robin Lansiquot's security portfolio: a static site in `site/`, served by GitHub Pages.

Preview it locally:

```bash
python3 -m http.server 8788 --bind 127.0.0.1 --directory site
```

## Projects

- **sca-triage**: [case study](https://dotrobin.dev/sca-triage.html), [repo](https://github.com/lansiquo/sca-triage), [npm](https://www.npmjs.com/package/sca-triage).
- **sast-triage**: [case study](https://dotrobin.dev/sast-triage.html), [repo](https://github.com/lansiquo/sast-triage).

The case studies and each repository's README describe the tools and their current versions.

## Lab writeups

Academy, Blackpearl, Blue, Butler and Dev: isolated offline lab machines, each with an attack path, evidence screenshots and defensive findings. Evidence sources: [EVIDENCE.md](EVIDENCE.md).

## Release data

Each deploy refreshes release data in the published copy, never the repository, so releases need no site change.

- **Release pulse data.** No page draws a release pulse any more: the software factory page (`factory.html`) dropped it, and `pulse.js` is gone. The deploy still rebuilds `site/data/pulse.json` from the published releases of sast-triage and sca-triage, because the version labels below read it. If GitHub is unreachable, the committed copy stays.
- **Version labels.** The deploy fills three elements marked `data-release` and `data-release-format`, all on the sast-triage page: the two "Version X.Y" labels and the GitHub Action example (X.Y.Z). The homepage has no version labels and no JavaScript. None is filled by JavaScript.
- **Sources.** sast-triage: highest published `vX.Y.Z` GitHub release, no drafts or prereleases, from the rebuilt `site/data/pulse.json`. sca-triage: npm `dist-tags.latest` (what `npx sca-triage` runs), from `https://registry.npmjs.org/sca-triage`.
- **Fallback.** A label keeps its committed text if its version is unreadable or lower than that text. The deploy warns once and goes on. Unmarked text, like a note of which version something was checked on, is never rewritten.

The first line rebuilds the pulse data. Both lines fill a local copy:

```bash
python3 .github/scripts/build_pulse.py site
python3 .github/scripts/build_versions.py site
```

## Site checks

The Site checks workflow runs on each pull request and push to `main`. It checks the pages, runs the scripts' unit tests, and scans the JavaScript in `site/` and Python in `.github/scripts/` with [sast-triage](https://github.com/lansiquo/sast-triage), pinned to a release's full commit. A pull request fails only on P1 findings it adds over its base branch. A push to `main` scans every file and fails on any P1.
