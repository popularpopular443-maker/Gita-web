# Gita Life Guide

A beginner-friendly multilingual Bhagavad Gita guidance website prototype.

## Run locally

1. Install Node.js 20 or newer.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open http://localhost:3000.

## Enable AI answers

Set `OPENAI_API_KEY` in your environment or hosting provider's secret settings. Never put the key in frontend JavaScript or commit it to GitHub.

The app uses the OpenAI Responses API. Set `OPENAI_MODEL` if you want to use another model available to your account.

Without an API key, the app uses its small sample verse collection and shows a source-backed prototype explanation.

## Deploy to Render

1. Push this folder to a new GitHub repository.
2. Sign in to Render and choose **New + → Blueprint**.
3. Connect the repository containing `render.yaml`.
4. Review the service and deploy.
5. In the Render service's Environment settings, add `OPENAI_API_KEY` if you want AI-generated answers.
6. Open the `.onrender.com` URL Render assigns to the service.

The starter dataset contains only a few example verses. It is not the complete Bhagavad Gita. Verify verse text and obtain permission for translations before public production use.
