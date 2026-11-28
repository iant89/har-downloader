# Harbor HAR downloader

A React + TypeScript browser app for extracting Firefox HAR response bodies and packaging them as a ZIP. Built with [Enterprise UI](https://github.com/iant89/ENTERPRISE-UI); the bundled tarball is built from that repository because the package is not yet published to npm.

## Run

```sh
npm install
npm run dev
```

Export a HAR from Firefox Network Monitor (prefer “Save All As HAR” with response bodies included), import it, and start the download. Embedded text and base64 bodies are extracted locally. Entries without embedded bodies are fetched without credentials; the remote server must allow CORS and the resource must still be available. If any entry fails, the app reports it and will not offer an incomplete ZIP; retry after correcting the source. Duplicate filenames are renamed in the archive. HAR files can contain sensitive data: inspect them before sharing the resulting archive.
