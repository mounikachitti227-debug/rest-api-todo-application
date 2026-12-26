# Daylist — REST API Based To-Do Application

A responsive task workspace built with React, Vite, Express, and SQLite.

## Features

- Create, edit, complete, and delete tasks
- Set priority, notes, and due dates
- Search and filter tasks by completion status
- Track progress in the dashboard
- Persist tasks in SQLite through a REST API

## Run locally

Use Node.js 22.13 or newer.

~~~bash
npm install
npm run dev
~~~

Open http://localhost:5174. The database is created automatically in data/tasks.db.

For a production build, run npm run build, then npm start.

## API endpoints

| Method | Path | Action |
| --- | --- | --- |
| GET | /api/tasks | List tasks |
| GET | /api/tasks/:id | Get a task |
| POST | /api/tasks | Create a task |
| PUT | /api/tasks/:id | Update a task |
| DELETE | /api/tasks/:id | Delete a task |

The local database is excluded from Git. This learning project is intended for local use.
