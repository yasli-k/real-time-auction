Vue.createApp({
  data() {
    return {
      socket: null,
      bidderName: "",
      adminKey: "", //admin login
      auctions: [],
      bidAmount: "",
      totalBidders: 0,
      joined: false,
      currentIndex: 0,
      touchStartX: null,
      timeLeft: "",
      isAdmin: false, //track admin status
      winMessage: "",
    };
  },
  computed: {
    currentAuction() {
      return (
        this.auctions[this.currentIndex] || {
          imageUrl: "/images/placeholder.jpg",
          item: "Loading...",
          description: "Fetching item details...",
          currentBid: 0,
          highestBidder: null,
          status: "pending",
          id: null,
          endTime: null,
        }
      );
    },
  },
  methods: {
    connectSocket() {
      this.socket = new WebSocket("wss://s25-websocket-yasli-k.onrender.com");
      this.socket.addEventListener("message", (message) => {
        this.socketReceive(message);
      });
    },
    socketReceive(message) {
      const data = JSON.parse(message.data);
      console.log("Received from server:", data);

      if (data.action === "init") {
        console.log("Initial auctions:", data.auctions);
        this.auctions = data.auctions;
      }
      if (data.action === "bidderJoined") this.totalBidders = data.totalBidders;

      if (data.action === "bidUpdated") {
        const auction = this.auctions.find((a) => a.id === data.auctionId);
        if (auction) {
          auction.currentBid = data.currentBid;
          auction.highestBidder = data.highestBidder;
          console.log("bid updated for auction:", auction);
        }
      }
      //Start timer when auction begins
      if (data.action === "auctionStarted") {
        const auction = this.auctions.find((a) => a.id === data.auctionId);
        if (auction) {
          auction.status = "active";
          auction.endTime = data.endTime;
          console.log("Auction started:", auction.item);
        }
      }

      //Update UI and stop timer for ended auctions
      if (data.action === "auctionEnded") {
        const auction = this.auctions.find((a) => a.id === data.auctionId);
        if (auction) {
          auction.status = "ended";
          auction.endTime = null; // Clear end time
          this.timeLeft = "Ended"; // Stop timer display
          console.log(
            "Auction ended:",
            auction.item,
            "Winner:",
            auction.highestBidder
          );
          if (this.isAdmin) {
            this.winMessage = `Auction for ${auction.item} ended! Winner: ${
              auction.highestBidder || "None"
            }`;
            setTimeout(() => (this.winMessage = ""), 5000); // Clear after 5s
          }
        }
      }

      //Notify winner with alert and persistent message
      if (data.action === "youWon") {
        alert(`Congratulations! You won ${data.item} for $${data.finalBid}!`);
        this.winMessage = `You won ${data.item} for $${data.finalBid}!`;
        console.log("Winner notified:", data.item);
        setTimeout(() => (this.winMessage = ""), 5000);
      }

      if (data.action === "bidderLeft") this.totalBidders = data.totalBidders;
    },
    joinAuction() {
      if (this.bidderName.trim()) {
        this.socket.send(
          JSON.stringify({
            action: "joinAuction",
            bidderName: this.bidderName,
            adminKey: this.adminKey,
          })
        );
        this.isAdmin = this.adminKey === "yasli"; // Check if admin
        this.joined = true;
        localStorage.setItem("bidderName", this.bidderName);
        localStorage.setItem("adminKey", this.adminKey);
        localStorage.setItem("joined", "true");
        this.$nextTick(() => {
          this.setupTouchListeners();
          this.startTimer();
        });
      }
    },
    placeBid(auctionId) {
      if (this.bidAmount && this.joined) {
        this.socket.send(
          JSON.stringify({
            action: "placeBid",
            auctionId: auctionId,
            bid: Number(this.bidAmount),
            bidderName: this.bidderName,
          })
        );
        this.bidAmount = "";
        console.log("Bid placed:", this.bidAmount, "on auction:", auctionId);
      }
    },
    //Admin starts auction with confirmation
    startAuction(auctionId) {
      if (
        this.isAdmin &&
        confirm(`Start auction for ${this.currentAuction.item}?`)
      ) {
        this.socket.send(
          JSON.stringify({
            action: "startAuction",
            auctionId: auctionId,
            adminKey: "yasli",
          })
        );
        this.winMessage = `Started auction for ${this.currentAuction.item}!`;
        setTimeout(() => (this.winMessage = ""), 5000);
      }
    },
    //Admin manually ends the auction
    endAuction(auctionId) {
      if (
        this.isAdmin &&
        confirm(`End auction for ${this.currentAuction.item}?`)
      ) {
        this.socket.send(
          JSON.stringify({
            action: "endAuction",
            auctionId: auctionId,
            adminKey: "yasli",
          })
        );
        console.log("End auction requested for:", auctionId); // Debug
      }
    },

    prevAuction() {
      if (this.currentIndex > 0) this.currentIndex--;
      this.winMessage = ""; // Clear message when changing auctions
    },
    nextAuction() {
      if (this.currentIndex < this.auctions.length - 1) this.currentIndex++;
      this.winMessage = ""; // Clear message when changing auctions
    },
    handleTouchStart(event) {
      this.touchStartX = event.touches[0].clientX;
    },
    //Detect swipe direction based on touch movement
    handleTouchMove(event) {
      if (this.touchStartX === null) return; // Avoid processing if no start point
      const touchEndX = event.touches[0].clientX;
      const diff = this.touchStartX - touchEndX; // Positive = swipe left, negative = swipe right

      // Swipe threshold of 50px to trigger navigation
      if (diff > 50 && this.currentIndex < this.auctions.length - 1) {
        this.nextAuction();
        this.touchStartX = null; // Reset to prevent repeat triggers
      } else if (diff < -50 && this.currentIndex > 0) {
        this.prevAuction();
        this.touchStartX = null;
      }
    },
    handleTouchEnd() {
      this.touchStartX = null; // Clean up after swipe ends
    },
    //Ensure slider exists before adding touch events
    setupTouchListeners() {
      const slider = document.querySelector(".slider");
      if (slider) {
        slider.addEventListener("touchstart", this.handleTouchStart);
        slider.addEventListener("touchmove", this.handleTouchMove);
        slider.addEventListener("touchend", this.handleTouchEnd);
        console.log("Touch listeners added to slider");
      } else {
        console.error("Slider element not found - DOM might not be ready");
      }
    },
    //Update timer based on auction status
    startTimer() {
      setInterval(() => {
        if (this.currentAuction.status === "ended") {
          this.timeLeft = "Ended"; // Change: Ensure ended auctions show as ended
        } else if (
          this.currentAuction.status === "active" &&
          this.currentAuction.endTime
        ) {
          const now = Date.now();
          const timeRemaining = this.currentAuction.endTime - now;
          if (timeRemaining > 0) {
            const minutes = Math.floor(timeRemaining / 60000);
            const seconds = Math.floor((timeRemaining % 60000) / 1000);
            this.timeLeft = `${minutes}m ${seconds}s`;
          } else {
            this.timeLeft = "Time’s Up!";
          }
        } else if (this.currentAuction.status === "pending") {
          this.timeLeft = "Waiting to Start";
        }
      }, 1000); // Update every second
    },
  },
  created() {
    console.log("Auction app created");
    this.connectSocket();
  },
}).mount("#app");
