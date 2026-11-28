# Harbor HAR downloader

A React + TypeScript app for extracting Firefox HAR response bodies and packaging them as a ZIP. Built with [Enterprise UI](https://github.com/iant89/ENTERPRISE-UI); the bundled tarball is built from that repository because the package is not yet published to npm.

## Run

Requires Node.js 22.6 or newer.

```sh
npm install
npm run dev
# or npm run build && npm run preview
npm test
```

Export a HAR from Firefox Network Monitor (prefer “Save All As HAR” with response bodies included), import it, and start the download. Embedded text and base64 bodies are extracted in the browser by default. To request fresh copies, select **Fetch all files again**. Missing response bodies are always fetched.

For fetched files, Harbor can use the headers and cookies recorded for each individual request. If no Cookie header is present, cookies are assembled from the HAR request's cookie list. You can disable HAR headers and add or replace headers using the request settings, one `Name: value` per line. Overrides apply to **every** replayed URL, potentially across different hosts. Do not put credentials in overrides unless you trust every destination. Embedded bodies do not use request headers. A HAR may not contain cookies or authorization headers if Firefox omitted or sanitized them.

Browsers cannot set certain headers such as Cookie directly, so replay requests are sent through the app's Node/Vite server. The HAR itself is not uploaded; the URL and selected request headers are sent to this server and then to the original destination. Run this app only in a trusted environment: HAR files and headers can contain credentials. The server should not be deployed as a public multi-user service. The replay endpoint checks request origin, blocks private and reserved network addresses, pins DNS resolution, limits response size to 100 MB, and does not follow redirects (to avoid leaking credentials). Transport/hop-by-hop and `Sec-*` headers are not forwarded. Only GET requests are replayed; non-GET entries require an embedded response body. The server must be able to reach the requested URLs. Static-only deployments do not provide the replay endpoint.

If any entry fails, the app reports it and will not offer an incomplete ZIP; retry after correcting the source. Duplicate filenames are renamed in the archive. Inspect archives before sharing them.

Click any column heading in the captured-files table to sort ascending or descending. Completed downloads whose actual contents are empty are flagged in the main table and listed separately at the bottom, regardless of search or status filters. Empty files are still included in the ZIP; a recorded size of zero alone does not flag a file before it has been downloaded.

The **HAR content** column shows the actual decoded response body bytes stored in the HAR for each entry (not the HAR's reported response size). `—` means no readable embedded body is available. If a completed download is empty and the HAR contains a non-empty body for that entry, choose **Use HAR contents** in the empty-files table. Harbor replaces that file's contents and rebuilds the ZIP when all files are complete. An empty or absent embedded body cannot replace an empty download.
