# Deployment

## Automatic deployments are off

`vercel.json` sets:

```json
"git": { "deploymentEnabled": false }
```

With this set, Vercel ignores every push: no preview deployment for a branch or
pull request, and no production deployment when a branch merges into `main`.
Nothing in this repository deploys itself.

### Re-enabling automatic deployments

Delete the `git` block from `vercel.json`, or set it per branch:

```json
"git": { "deploymentEnabled": { "main": true } }
```

With the per-branch form, only the branches you name deploy. Commit the change
and push; the next push to a listed branch deploys.

To deploy once without turning the automation back on, run `vercel deploy` for a
preview or `vercel deploy --prod` for production from a checkout that is linked
to the project. The CLI ignores `git.deploymentEnabled`.

See <https://vercel.com/docs/project-configuration#git.deploymentenabled>.
