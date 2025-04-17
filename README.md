# 🧑‍⚖️ Real-Time Auction App

This project is a **real-time auction web application** built using **Vue.js** and **WebSocket**. Users can join as bidders and place live bids on various auction items. An admin can manage the auction flow by starting and ending individual auctions.

## 📸 QR Code (Live App or Demo)

Scan the QR code below to view the app:

![Auction QR Code](auction.png)

---

## 🚀 Features

- 👤 Join the auction as a bidder
- 🧑‍💼 Admin login to manage auctions
- ⏱️ Live bidding with timer and auction states
- 📡 Real-time updates using WebSocket
- 📱 Responsive design
- 🎨 Simple and clean UI

---

## 🛠️ Tech Stack

- **Frontend**: Vue.js (v3), HTML, CSS
- **Backend**: Node.js, Express.js, WebSocket (ws)
- **Styling**: Custom CSS with a responsive design
- **Dependencies**:
  - Vue.js (CDN: https://unpkg.com/vue@3/dist/vue.global.js)
  - Express.js
  - ws (WebSocket)

---

## 📁 Project Structure

```bash
- `index.html`: Main HTML file with the auction interface.
- `app.js`: Vue.js application logic for frontend interactivity and WebSocket communication.
- `style.css`: Custom styles for the application.
- `index.js`: Backend server logic using Express.js and WebSocket.
- `public/`: Static assets (e.g., images for auction items).
```

## Usage

- **Joining**: Enter a unique name to join the auction. Optionally, use the admin key "yasli" for admin privileges.
- **Bidding**: When an auction is active, enter a bid amount higher than the current bid and submit.
- **Navigation**: Use "Previous" and "Next" buttons or swipe left/right on mobile to view different auction items.
- **Admin Actions**:
- Start an auction by clicking "Start Auction" (admin only).
- End an auction manually by clicking "End Auction" (admin only).
- **Winning**: If you win an auction, you'll receive an alert and a temporary on-screen message.

## QR Code

Scan the QR code below to access the deployed application:

![QR Code](auction.png)
