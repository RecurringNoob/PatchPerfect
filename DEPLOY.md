# Deploy to Netlify
No build command is needed. `index.html` is the whole app.

## Option 1: Drag and drop (quickest)
1. Unzip the project.
2. Sign in to Netlify and open https://app.netlify.com/drop
3. Drag the `patch-editor` folder onto the page.
4. To update, drop the folder again on the project's **Deploys** page.

## Option 2: From GitHub (better for a resume)
1. In the project folder:
       git init && git add . && git commit -m "Patch editor"
       git branch -M main
2. Create an empty GitHub repository, then:
       git remote add origin <your-repo-url>
       git push -u origin main
3. In Netlify, add a new project and import that repository.
4. Leave the build command empty and set the publish directory to `.`
5. Deploy. Each push to `main` now updates the site.

## Check after deploying
- Open the URL in a private window, so you see what a visitor sees. If it asks for a login, change the project's visibility settings.
- Load a patch, edit it, save it, and run `git apply --check` on a plain diff.
