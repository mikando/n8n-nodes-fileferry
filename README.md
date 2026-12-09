# FileFerry for n8n

Upload a binary file and pass an expiring download link to the next step in your workflow. Each successful input item produces one output item with a `downloadUrl`. The connected FileFerry account owns the file and supplies its quota.

## Installation

On self-hosted n8n, install the release archive from inside the n8n user's `~/.n8n/nodes` directory with `npm install /path/to/n8n-nodes-fileferry-VERSION.tgz` and restart n8n. In Docker, use a persistent volume for the n8n user directory. Installation from the n8n Cloud node picker requires n8n verification.

## Credentials

Add **FileFerry → Share File** and create a **FileFerry OAuth2 API** credential. Give the **OAuth Redirect URL** shown by n8n to the FileFerry service operator for registration. For a remote instance, use its exact HTTPS callback. Select **Connect my account** and sign in with the same Microsoft or Google account you use in your FileFerry app. The node uses authorization code with S256 PKCE. n8n stores and refreshes the tokens.

## Example workflow

Import [Share a text file for one day](examples/share-file.json) using **Import from File**, select your FileFerry credential and execute the workflow. It creates a sample report, shares it, and displays the resulting link. To use an existing file from cloud storage, follow the steps below.

1. Use **Google Drive → Download file** to return a file in the binary field `data`. For a local workflow, **Read/Write Files from Disk** can supply the same field.
2. Add **FileFerry → Share File**, select the credential, set **Input Binary Field** to `data`, and set **Keep File for Days** to `1`. The allowed range is 1–365 whole days.
3. Optionally set **Options → Download Password**. To display a logo on the password page, also set **Logo URL** to an absolute HTTPS image URL.
4. Connect **Edit Fields (Set)**. Add a string named `downloadUrl` with the expression `{{ $json.downloadUrl }}`. Each input item gets its own link.

Files must be non-empty. The node buffers each upload in worker memory. Use **Usage** or **Shared files** in a FileFerry client signed in to the same account to manage quota or retrieve an earlier link.

[FileFerry integration guide](https://fileferry.tinysmartapps.com/n8n/)

## Development and release

Use Node.js 24. Run `npm ci`, `npm run lint`, and `npm test` (which builds the package). Run `npm pack` to generate an installable archive.

The GitHub Actions workflow `publish.yml` publishes a matching `vX.Y.Z` tag to npm with provenance. Configure npm trusted publishing for `mikando/n8n-nodes-fileferry` and workflow `publish.yml` before pushing a release tag. Submit the published version through the [n8n Creator Portal](https://creators.n8n.io/nodes).

## License

MIT. See [LICENSE](LICENSE).
