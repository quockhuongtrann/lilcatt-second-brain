# lilcatt second brain

Study guides and notes, one folder per topic. Plain HTML, CSS and JavaScript: open `index.html` in a browser. Only the RAG diagram has a build step.

## Add a topic

1. Copy the folder `topics/_template` to `topics/<topic-name>`.
2. Edit its `index.html`: title, header, menu links and sections.
3. Link it from the root `index.html`.

Everything here is published, so keep passwords, keys, personal details and other people's copyrighted files out. PDFs are ignored by `.gitignore`.

## Layout

| Path | Holds |
| --- | --- |
| `index.html` | Home: developer portfolio, self-contained (styles inside the file) |
| `home/avatar.png`, `share.jpg` | Tab icon and link-preview picture of the home page |
| `topics/aws-aip-c01/` | AIP-C01 study guide (`index.html`) and course notes (`course.html`) |
| `topics/aws-aip-c01/rag/` | Interactive RAG pipeline diagram (`build/` is generated) |
| `diagrams/rag/` | Source of that diagram (React Flow) |
| `topics/_template/` | Starting point for a new topic |
| `assets/style.css` | Look of the topic pages, same colours as the home page |
| `assets/app.js` | Tabs, checklist progress and notes filter |

Checklist ticks are saved in each visitor's own browser, keyed by the checkbox `id`. Keep the ids when you reword an item.

## The AIP-C01 guide

Unofficial, not affiliated with AWS. Facts were checked on 16 December 2026; confirm them in the [official exam guide](https://docs.aws.amazon.com/aws-certification/latest/ai-professional-01/ai-professional-01.html).

## Change the RAG diagram

The boxes and their notes are in `diagrams/rag/src/pipeline.js`. Rebuild, then commit the source and `build/` together:

```
cd diagrams/rag
npm install
npm run build
```

## Publish with GitHub Pages

In the repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save. The site appears at `https://quockhuongtrann.github.io/lilcatt-second-brain/`. On a free GitHub account the repository must be public.
