# BookSwap

A modern peer-to-peer book exchange web app for students, upgraded with a polished startup-style UI, Gemini AI backend integration, and email request notifications.

## Features

- **Add & Discover Books**
  - Add books with title, author, year, owner, and AI-generated description
  - Search books by title, author, year, or owner
  - Responsive card grid layout with glassmorphism/neumorphism styling

- **Smart AI Features**
  - AI Insight modal for book usefulness and reader recommendations
  - Smart request message generation powered by Gemini API
  - Auto-fill request messages with one click

- **Request Management & Notifications**
  - Send polite book requests with student name and email
  - Email notifications sent to book owners when requests are received
  - Requests dashboard to view all incoming requests for your books
  - Mark requests as read
  - Direct email contact links for owners and requesters

- **User Experience**
  - Loading spinner, skeleton cards, toast notifications
  - Animated UI interactions and page reveal animations
  - Dark mode toggle with preference saved in localStorage
  - Fully responsive design for mobile and desktop

- **Backend Security**
  - Backend API routes to avoid exposing Gemini API key in frontend
  - JSON file-based request storage (no external database needed)
  - Secure email configuration via environment variables

## Project Structure

- `index.html` — front-end UI
- `styles.css` — app styling and animations
- `scripts.js` — interactive behavior, local storage, and backend calls
- `server.js` — Node.js + Express backend for Gemini API requests
- `package.json` — backend dependencies and start script
- `.env` — Gemini API key configuration (not tracked by git)
- `.gitignore` — ignores `node_modules` and `.env`

## Requirements

- Node.js 18+ installed
- Gemini API key from Google Cloud

## Setup

1. Open the project folder in your terminal.
2. Install dependencies:

```bash
npm install
```

3. Create or update `.env` with your Gemini API key and email settings:

```env
# Gemini API Configuration
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE

# Email Configuration (Gmail example)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# Enable email notifications (true/false)
SEND_EMAIL_NOTIFICATIONS=true
```

**Email Setup Instructions:**
- For Gmail: Use an [App Password](https://support.google.com/accounts/answer/185833) instead of your regular password
- For other providers: Update `EMAIL_SERVICE` and credentials accordingly
- Set `SEND_EMAIL_NOTIFICATIONS=false` to disable emails during testing

## Run Locally

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

## Usage

### Adding Books
1. Fill in book details (title, author, year, and your name/email).
2. Click **Generate Description** to fetch an AI summary from the backend.
3. Click **Add Book** to list it for exchange.

### Discovering & Requesting Books
1. Use the search field to filter available books by title, author, year, or owner.
2. Click **AI Insight** for a smart recommendation on why the book is useful.
3. Click **Request Book** to send a polite request:
   - Enter your name and email
   - Customize or auto-fill the message using AI
   - Click **Send Request** to notify the book owner

### Managing Requests (Book Owner)
1. Scroll to **Your Requests** section
2. Enter your email address and click **Load**
3. View all incoming requests for your books:
   - See who requested, when, and their message
   - Click the requester's email to reply directly
   - Requests marked as "New" or "Read"

## Notes

- The frontend does not use any direct Gemini API key (kept secure on backend).
- Backend API endpoints:
  - `POST /api/generate-description` — Generate AI summaries
  - `POST /api/generate-request-message` — Generate polite request messages
  - `POST /api/send-request` — Save requests and send email notifications
  - `GET /api/requests/:email` — Fetch requests for a specific email
- **Book Storage:** Stored locally in browser `localStorage` for persistence.
- **Request Storage:** Stored in `data.json` file on the server.
- **Email Notifications:** Sent to book owners when a request is received (if configured).
- **No External Database:** Uses simple JSON file storage for requests (runs offline).

## Data Files

- `data.json` — Server-side request storage (auto-created on first request)

## Troubleshooting

**No books showing?**
- If using the app for the first time, books are stored in browser localStorage.
- Add a book by filling out the form and clicking **Add Book**.

**Email notifications not working?**
- Check `.env` file for `SEND_EMAIL_NOTIFICATIONS=true`
- Verify email credentials (Gmail: use App Password, not regular password)
- Check server console logs for email errors
- During testing, set `SEND_EMAIL_NOTIFICATIONS=false` to skip emails

**API errors?**
- Ensure Gemini API key is valid in `.env`
- Check that server is running (`npm start`)
- Open browser dev tools (F12) → Console tab to see client errors

**Requests not showing?**
- Enter the **exact** email address that received the request
- Check that the server is running and data.json exists

## License

MIT License
