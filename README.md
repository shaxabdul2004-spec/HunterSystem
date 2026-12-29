# System Workout RPG (website)

A workout tracker that plays like an RPG. Plain files, no server of its own: any https web host works, for example GitHub Pages.

Without setup the app works with no accounts, and progress stays in the browser. The steps below switch on accounts (Google, or email and password) with progress saved in the cloud.

## Online accounts

1. **Create a project.** Open https://console.firebase.google.com, choose *Create a project*, and pick a name players may see, because sign-in emails show it. Analytics isn't needed.
2. **Switch on sign-in.** *Authentication* → *Get started* → *Sign-in method*: enable **Email/Password** and **Google**.
3. **Allow the website.** *Authentication* → *Settings* → *Authorized domains* → add the site's domain, for example `name.github.io`, without `https://` or a path.
4. **Create the database.** *Firestore Database* → *Create database* → *Production mode*. Choose the location with care: it can't be changed later.
5. **Add the rules.** *Firestore Database* → *Rules*: replace everything with the text of `firestore.rules`, then *Publish*. Without this step nothing is saved.
6. **Connect the app.** *Project settings* (gear) → *Your apps* → *Web* (`</>`) → register the app. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `config.js`. These values are meant to be public; the rules protect the data.

Then open the site, create an account, finish a set, and sign in on a second device to see the same progress.

## What is stored

| Place | Content |
|---|---|
| Firebase Authentication | the email address and how the person signs in |
| `players/<id>` | hunter name, program, goal and all progress |
| `players/<id>/backups/…` | automatic copies: 7 daily, 4 weekly |

Only the owner of an account can read these through the app. The owner of the Firebase project can see them in the console. *Account → Delete account* removes all three.

## How saving works

- Every save has a number that grows by one. The database refuses a save made from an old copy, so a forgotten tab or an offline phone can't wipe newer progress.
- If two devices both changed something, the app asks which progress to keep. The other one stays in that device's backups.
- Without a connection everything is kept on the device and uploads later.

## Files

`index.html` is the app, `sw.js` keeps an offline copy of it, `lang/` the translations, `img/` the pictures, `icons/` the logo and the share picture, `privacy.html` and `terms.html` the legal pages, `config.js` the Firebase keys, `cloud.js` the sign-in and saving code. `cloud.js` is built from `src/cloud.src.js`:

```bash
npm install firebase esbuild && npx esbuild src/cloud.src.js --bundle --minify --format=iife --target=es2020 --define:__TEST__=false --outfile=cloud.js
```

If the site's address changes, update the `og:url` and `og:image` addresses near the top of `index.html`, or shared links will lose their picture.

`sw.js` carries a version made from the contents of all files. After any change to the site it must get a new version name (`syswo-…`), or players keep the old copy.
