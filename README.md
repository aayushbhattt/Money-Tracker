# 💰 Money Manage

A minimalistic, mobile-first money management web application for tracking personal expenses with Firebase Firestore backend.

## ✨ Features

- 💵 Track transactions (amount, recipient, category, description, date)
- ✏️ Edit and delete transactions with custom confirmation modal
- 🔍 Real-time search with detailed view (press Enter)
- 🏷️ Category filtering (Shop, Person, Online, Bills, Other)
- 📅 Date range filtering (Today, This Week, This Month)
- 📊 Pie chart visualization of spending by category
- 💜 Beautiful purple gradient UI design
- 📱 Mobile-first responsive design
- ☁️ Cloud storage with Firebase Firestore
- 🔄 Real-time sync across devices

## 🚀 Setup Instructions

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Firebase account (free tier works great!)

### Step 1: Clone the Repository

```bash
git clone <your-repo-url>
cd Money\ Manage
```

### Step 2: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and follow the wizard
3. Once created, click on the web icon (</>) to add a web app
4. Register your app with a nickname (e.g., "Money Manage")
5. Copy the Firebase config object

### Step 3: Enable Firestore

1. In your Firebase project console, click "Firestore Database"
2. Click "Create database"
3. Choose "Start in **test mode**" (for development)
4. Select a location closest to you

> **Note**: Test mode Firestore rules allow public read/write access. This is fine for personal use, but consider adding security rules for production use.

### Step 4: Create Your Config File

1. Copy the template file:

   ```bash
   cp firebase-config.template.js firebase-config.js
   ```

2. Open `firebase-config.js` in your text editor

3. Replace the placeholder values with your actual Firebase config:

   ```javascript
   export const firebaseConfig = {
     apiKey: "YOUR_ACTUAL_API_KEY",
     authDomain: "your-project-id.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project-id.firebasestorage.app",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID",
     measurementId: "YOUR_MEASUREMENT_ID",
   };
   ```

4. Save the file

### Step 5: Run the App

Since this is a pure HTML/CSS/JS app, you can run it using:

**Option 1: Simple HTTP Server (Recommended)**

```bash
# If you have Python installed:
python3 -m http.server 8000

# Or using Node.js:
npx http-server
```

**Option 2: VS Code Live Server**

- Install the "Live Server" extension
- Right-click `index.html` and select "Open with Live Server"

**Option 3: Direct File Opening**

- Simply open `index.html` in your browser
- Note: Some browsers may block Firebase SDK imports from file:// protocol

### Step 6: Start Using!

1. Open your browser to `http://localhost:8000`
2. Click the `+` button to add your first transaction
3. Fill in the details and submit
4. Watch your data sync to Firestore!

## 🎯 Usage Guide

### Adding Transactions

1. Click the `+` button (or FAB on mobile)
2. Fill in:
   - **Amount**: How much you paid
   - **Paid To**: Shop name or person
   - **Category**: Select from dropdown
   - **Description**: Optional notes
   - **Date**: Auto-selects today
3. Submit to save

### Search & Filter

- **Search**: Type recipient name in search box
- **Detail View**: Press Enter after searching to see expanded cards
- **Category Filter**: Click category pills to filter
- **Date Filter**: Use dropdown to filter by date range
- **Filtered Total**: See total amount for visible transactions

### Editing & Deleting

- Click **Edit** to modify a transaction
- Click **Delete** to remove (with confirmation)

## 🔒 Security Notes

### API Key Safety

- `firebase-config.js` is gitignored and won't be committed
- Never commit real API keys to GitHub
- The template file (`firebase-config.template.js`) is safe to commit

### Firebase Security Rules

By default, Firestore is in test mode (public read/write). For better security:

1. Go to Firebase Console > Firestore > Rules
2. Update the rules:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /transactions/{transaction} {
         // Allow read/write for now (consider adding auth later)
         allow read, write: if true;
       }
     }
   }
   ```

## 📁 Project Structure

```
Money Manage/
├── index.html                      # Main HTML file
├── style.css                       # Stylesheet
├── app.js                         # Main JavaScript (Firestore integrated)
├── firebase-config.js             # Your Firebase config (gitignored)
├── firebase-config.template.js    # Template for GitHub
├── .gitignore                     # Git ignore file
└── README.md                      # This file
```

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase Firestore (NoSQL cloud database)
- **Charts**: Chart.js (via CDN)
- **Firebase SDK**: v10.8.0 (via CDN)

## 🌟 Features in Detail

### Real-time Sync

- Data syncs automatically across all tabs/devices
- No manual refresh needed
- Changes appear instantly

### Offline Support

- Firestore caches data locally
- Works offline and syncs when back online

### Mobile-First Design

- Optimized for phone usage
- Responsive on all screen sizes
- Touch-friendly tap targets

## 🐛 Troubleshooting

**Firebase not loading?**

- Check your `firebase-config.js` has correct values
- Ensure you're using a local server (not file://)
- Open browser console to see error messages

**No data showing?**

- Check Firestore rules allow read access
- Verify you created the database in Firebase Console
- Check browser console for errors

**Can't add transactions?**

- Verify Firestore rules allow write access
- Check your internet connection
- Look for errors in browser console

## 📝 License

This project is open source and available for personal use.

## 🤝 Contributing

Feel free to fork this project and customize it for your needs!

## 💡 Future Enhancements

- User authentication (multiple users)
- Budget goals and alerts
- Export to CSV/PDF
- Income tracking
- Recurring transactions
- Dark mode toggle

---

Made with 💜 by Aayush
