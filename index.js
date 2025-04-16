const express = require("express");
const WebSocket = require("ws");

const app = express();
app.use(express.static("public"));

const server = app.listen(3000, () => {
  console.log("Auction server is ready on port 3000...");
});

const wss = new WebSocket.WebSocketServer({ server });
const now = Date.now();
let auctions = [
  {
    id: 1,
    item: "Vintage Painting",
    currentBid: 100,
    highestBidder: null,
    status: "pending", // pending, active, or ended
    imageUrl: "/images/painting.jpg",
    description:
      "A 19th-century oil painting with vibrant hues, signed by a lesser-known master.",
    endTime: null, // Set when started
  },
  {
    id: 2,
    item: "Antique Vase",
    currentBid: 530,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/vase.png",
    description:
      "A rare Ming dynasty vase, intricately designed and in excellent condition.",
    endTime: null,
  },
  {
    id: 3,
    item: "Gold Necklace",
    currentBid: 200,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/necklace.jpg",
    description:
      "A stunning 24k gold necklace with intricate designs, perfect for any occasion.",
    endTime: null,
  },
  {
    id: 4,
    item: "Rare Book",
    currentBid: 75,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/book.jpg",
    description:
      "A first edition of a classic novel, complete with original illustrations.",
    endTime: null,
  },
  {
    id: 5,
    item: "Marble Statue",
    currentBid: 300,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/statue.jpg",
    description:
      "An exquisite marble statue from the Renaissance period, showcasing masterful craftsmanship.",
    endTime: null,
  },
  {
    id: 6,
    item: "Old Clock",
    currentBid: 120,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/clock.jpg",
    description:
      "A beautifully crafted wooden clock from the Victorian era, still in working condition.",
    endTime: null,
  },
  {
    id: 7,
    item: "Silver Teapot",
    currentBid: 80,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/teapot.jpg",
    description:
      "An elegant silver teapot with intricate engravings, perfect for tea enthusiasts.",
    endTime: null,
  },
  {
    id: 8,
    item: "Crystal Chandelier",
    currentBid: 500,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/chandelier.jpg",
    description:
      "A stunning crystal chandelier that adds elegance to any room.",
    endTime: null,
  },
  {
    id: 9,
    item: "Leather Armchair",
    currentBid: 150,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/armchair.jpg",
    description:
      "A vintage leather armchair that combines comfort with classic design.",
    endTime: null,
  },
  {
    id: 10,
    item: "Porcelain Figurine",
    currentBid: 90,
    highestBidder: null,
    status: "pending",
    imageUrl: "/images/figurine.jpg",
    description:
      "A delicate porcelain figurine, hand-painted and a perfect addition to any collection.",
    endTime: null,
  },
];
let bidders = [];

wss.on("connection", function (ws) {
  console.log("New bidder connected");

  ws.on("error", function error(err) {
    console.error("WebSocket error:", err);
  });

  ws.send(
    JSON.stringify({
      action: "init",
      auctions,
    })
  );
  console.log(
    "Sent init to new client:",
    auctions.map((a) => ({ id: a.id, status: a.status }))
  );

  ws.on("message", function message(data) {
    console.log("Received message from client!");
    let message = JSON.parse(data);

    if (message.action === "joinAuction") {
      bidders.push({
        name: message.bidderName,
        socket: ws,
      });
      broadcast({
        action: "bidderJoined",
        bidderName: message.bidderName,
        totalBidders: bidders.length,
      });
    }

    if (message.action === "placeBid") {
      const auction = auctions.find((a) => a.id === message.auctionId);
      if (
        auction &&
        auction.status === "active" &&
        message.bid > auction.currentBid
      ) {
        auction.currentBid = message.bid;
        auction.highestBidder = message.bidderName;

        broadcast({
          action: "bidUpdated",
          auctionId: auction.id,
          currentBid: auction.currentBid,
          highestBidder: auction.highestBidder,
        });
      }
    }
    // Admin starts auction, sets timer
    if (message.action === "startAuction" && message.adminKey === "yasli") {
      const auction = auctions.find((a) => a.id === message.auctionId);
      if (auction && auction.status === "pending") {
        auction.status = "active";
        auction.endTime = Date.now() + 5 * 60 * 1000; // 5 minutes from now
        broadcast({
          action: "auctionStarted",
          auctionId: auction.id,
          endTime: auction.endTime,
        });
      }
    }

    //Admin manually ends auction, must check key and notify winner
    if (message.action === "endAuction" && message.adminKey === "yasli") {
      const auction = auctions.find((a) => a.id === message.auctionId);
      if (auction && auction.status === "active") {
        auction.status = "ended";
        auction.endTime = null; // Clear end time
        broadcast({
          action: "auctionEnded",
          auctionId: auction.id,
          winner: auction.highestBidder,
          finalBid: auction.currentBid,
        });
        // Notify winner directly if there is one
        if (auction.highestBidder) {
          const winner = bidders.find((b) => b.name === auction.highestBidder);
          if (winner && winner.socket.readyState === WebSocket.OPEN) {
            winner.socket.send(
              JSON.stringify({
                action: "youWon",
                item: auction.item,
                finalBid: auction.currentBid,
              })
            );
          }
        }
      }
    }

    // Handle client disconnects
    ws.on("close", () => {
      const bidder = bidders.find((b) => b.socket === ws);
      if (bidder) {
        // Remove the bidder from the array using filter
        bidders = bidders.filter((b) => b.socket !== ws);
        broadcast({
          action: "bidderLeft",
          totalBidders: bidders.length,
        });
      }
    });
  });
});

// Auto-end auctions when time runs out
setInterval(() => {
  const now = Date.now();
  auctions.forEach((auction) => {
    if (
      auction.status === "active" &&
      auction.endTime &&
      now >= auction.endTime
    ) {
      auction.status = "ended";
      auction.endTime = null; // Clear end time
      broadcast({
        action: "auctionEnded",
        auctionId: auction.id,
        winner: auction.highestBidder,
        finalBid: auction.currentBid,
      });
      // Notify winner directly
      if (auction.highestBidder) {
        const winner = bidders.find((b) => b.name === auction.highestBidder);
        if (winner && winner.socket.readyState === WebSocket.OPEN) {
          winner.socket.send(
            JSON.stringify({
              action: "youWon",
              item: auction.item,
              finalBid: auction.currentBid,
            })
          );
        }
      }
    }
  });
}, 1000); // Check every second

// Send a message to all connected clients
function broadcast(data) {
  wss.clients.forEach(function each(client) {
    // Check if the client’s WebSocket is still open before sending
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}
