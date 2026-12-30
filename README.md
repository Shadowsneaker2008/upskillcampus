# NEXUS — The Ultimate Team Workspace

NEXUS is a dark, responsive team workspace for organizing projects and tracking tasks together.

## Features
- Firebase email/password authentication
- Create workspaces and invite teammates with a short invite code
- Shared task board with To do, In progress, and Done columns
- Task descriptions, priority labels, status updates, and deletion
- Express API with Firebase ID-token verification
- Firestore data storage and server-side access controls

## Technology
- Frontend: HTML, CSS, JavaScript modules
- Backend: Node.js and Express
- Authentication: Firebase Authentication
- Database: Cloud Firestore
- Version control: Git and GitHub

## Run locally
1. Install Node.js 20 or newer.
2. In Firebase Console, create a project and enable **Authentication → Email/Password**.
3. Create a Cloud Firestore database.
4. Register a Firebase Web App and copy its config into `public/app.js`, replacing the `YOUR_...` placeholders.
5. In Firebase project settings, generate a service account key. Keep the JSON private.
6. Copy `.env.example` to `.env` and set `FIREBASE_SERVICE_ACCOUNT` to the service-account JSON on one line.
7. Install and start:

```bash
npm install
npm start
```

Open http://localhost:3000.

## Security notes
- Never commit `.env`, service-account keys, or private credentials.
- Firestore client rules deny direct access. The Express server verifies Firebase ID tokens and uses the Admin SDK.
- Deploy the Node/Express server to a Node-compatible host. The static frontend and API are served by the same server in this setup; a static-only Netlify deployment will not run the Express API by itself.

## Repository structure
```
public/
  app.js
  index.html
  styles.css
src/
  server.js
.env.example
.gitignore
firestore.rules
package.json
README.md
```

## Team workflow
1. Clone the repository.
2. Create a feature branch for your assigned work.
3. Commit small, descriptive changes.
4. Open a pull request and review before merging.




## Team Contributions

### Sai
- Reviewed the project structure and frontend implementation.
- Assisted with project documentation and code organisation.
- Participated in reviewing the project workflow and GitHub collaboration.



### Manvith Raj
- Reviewed the project documentation and structure.
- Helped verify the project setup instructions.
- Contributed suggestions for improving project documentation.