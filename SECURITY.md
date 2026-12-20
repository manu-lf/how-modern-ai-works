# Security

This repository holds a static website: articles, figures and browser labs. The labs run entirely in the reader's browser, make no model calls and send no data anywhere, and the site has no server, accounts or forms.

## Reporting a problem

If you find a security problem, such as a script injection in a page or lab, a leaked secret or a compromised dependency, please report it privately through GitHub: on the repository's Security tab, choose "Report a vulnerability". Please do not open a public issue for it.

## How the repository is checked

These checks run automatically.

* **Code scanning** - CodeQL scans the JavaScript, the Python examples and the GitHub Actions workflows on every push and pull request, and monthly.
* **Secret scanning** - GitHub scans for leaked credentials, and push protection blocks pushes that contain them. Before each check-in, `npm run precheck` also checks for private material and common secret patterns.
* **Dependencies** - every dependency is pinned to an exact version (see the README). Dependabot reports known vulnerabilities and proposes grouped monthly updates for npm and GitHub Actions. The vendored libraries are upgraded by hand after checking their provenance.
