
import { useState, useEffect } from "react";
import "./App.css";

function App() {
  // Login states
  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Match scoreboard states
  const [match, setMatch] = useState(null);
  const [latestBall, setLatestBall] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);

  // Loading and WebSocket states
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] =
    useState("Connecting");

  // Chat states
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [chatError, setChatError] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  // Prediction states
  const [predictionBucket, setPredictionBucket] = useState("0-5");
  const [predictionOver, setPredictionOver] = useState("");
  const [predictionMessage, setPredictionMessage] = useState("");
  const [submittingPrediction, setSubmittingPrediction] =
    useState(false);

  // Leaderboard states
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  // Handle user login
  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("token", data.token);
      setToken(data.token);
      setPassword("");

      console.log("Login successful:", data.user);
    } catch (error) {
      setLoginError(error.message);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setEmail("");
    setPassword("");
    setChatMessages([]);
    setChatText("");
    setChatError("");
    setPredictionMessage("");
  };

  // Fetch previous chat messages
  const fetchChatMessages = async () => {
    const response = await fetch(
      "http://localhost:5000/api/matches/demo/chat",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to fetch chat messages"
      );
    }

    setChatMessages(data.messages || []);
  };

  // Fetch leaderboard
  const fetchLeaderboard = async () => {
    try {
      setLeaderboardLoading(true);
      setLeaderboardError("");

      const response = await fetch(
        "http://localhost:5000/api/matches/demo/leaderboard"
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load leaderboard"
        );
      }

      setLeaderboard(data.leaderboard || []);
    } catch (error) {
      setLeaderboardError(error.message);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  // Send a chat message
  const handleSendMessage = async (event) => {
    event.preventDefault();

    const messageText = chatText.trim();

    if (!messageText || sendingMessage) {
      return;
    }

    try {
      setSendingMessage(true);
      setChatError("");

      const response = await fetch(
        "http://localhost:5000/api/matches/demo/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            text: messageText
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send message"
        );
      }

      setChatText("");
      await fetchChatMessages();

      console.log("Chat message sent successfully:", data);
    } catch (error) {
      setChatError(error.message);
      console.error("Send chat error:", error);
    } finally {
      setSendingMessage(false);
    }
  };

  // Submit match prediction
  const handlePrediction = async (event) => {
    event.preventDefault();

    if (!predictionOver.trim()) {
      setPredictionMessage("Please enter an over number.");
      return;
    }

    const overNumber = Number(predictionOver);

    if (!Number.isInteger(overNumber) || overNumber < 1) {
      setPredictionMessage("Enter a valid over number.");
      return;
    }

    try {
      setSubmittingPrediction(true);
      setPredictionMessage("");

      const response = await fetch(
        "http://localhost:5000/api/matches/demo/prediction",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            innings: match.innings,
            over: overNumber,
            bucket: predictionBucket
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Prediction submission failed"
        );
      }

      setPredictionMessage(
        data.message || "Prediction submitted successfully!"
      );

      console.log("Prediction response:", data);

      await fetchLeaderboard();
    } catch (error) {
      setPredictionMessage(error.message);
      console.error("Prediction error:", error);
    } finally {
      setSubmittingPrediction(false);
    }
  };

  // Fetch match data and connect WebSocket
  useEffect(() => {
    let socket;
    let isCancelled = false;

    const connectToMatch = async () => {
      try {
        // Fetch initial scoreboard
        const matchResponse = await fetch(
          "http://localhost:5000/api/matches"
        );

        if (!matchResponse.ok) {
          throw new Error("Failed to fetch match details");
        }

        const matches = await matchResponse.json();

        if (!matches.length) {
          throw new Error("No matches found");
        }

        if (isCancelled) return;

        setMatch(matches[0]);
        setLoading(false);

        // Fetch initial leaderboard
        await fetchLeaderboard();

        // Fetch ball history
        const ballsResponse = await fetch(
          "http://localhost:5000/api/matches/demo/balls?since=0"
        );

        if (!ballsResponse.ok) {
          throw new Error("Failed to fetch ball history");
        }

        const balls = await ballsResponse.json();

        if (isCancelled) return;

        const latestSeq =
          balls.length > 0
            ? balls[balls.length - 1].seq
            : 0;

        // Connect WebSocket
        socket = new WebSocket(
          `ws://localhost:5000/ws?matchId=demo&since=${latestSeq}`
        );

        socket.onopen = () => {
          console.log("WebSocket connected!");
          setConnectionStatus("Live");
        };

        socket.onmessage = async (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type === "ball") {
              console.log("New ball received:", message.data);

              setLatestBall(message.data);

              setRecentBalls((previousBalls) => [
                ...previousBalls,
                message.data
              ].slice(-6));

              // Refresh scoreboard
              const response = await fetch(
                "http://localhost:5000/api/matches"
              );

              if (!response.ok) {
                throw new Error("Failed to update scoreboard");
              }

              const updatedMatches = await response.json();

              if (updatedMatches.length > 0) {
                setMatch(updatedMatches[0]);
              }

              // Refresh leaderboard
              await fetchLeaderboard();
            }

            // Receive live chat messages
            if (message.type === "chat") {
              console.log("New chat message:", message.data);

              setChatMessages((previousMessages) => {
                const alreadyExists = previousMessages.some(
                  (item) => item._id === message.data._id
                );

                if (alreadyExists) {
                  return previousMessages;
                }

                return [...previousMessages, message.data];
              });
            }
          } catch (error) {
            console.error(
              "Error processing WebSocket message:",
              error
            );
          }
        };

        socket.onclose = () => {
          setConnectionStatus("Disconnected");
          console.log("WebSocket disconnected!");
        };

        socket.onerror = (error) => {
          setConnectionStatus("Connection error");
          console.error("WebSocket error:", error);
        };
      } catch (error) {
        console.error("Error connecting to match:", error);
        setLoading(false);
      }
    };

    connectToMatch();

    return () => {
      isCancelled = true;

      if (socket) {
        socket.close();
      }
    };
  }, []);

  // Load chat history after login
  useEffect(() => {
    if (!token) {
      setChatMessages([]);
      return;
    }

    let isCancelled = false;

    const loadChat = async () => {
      try {
        setChatError("");

        const response = await fetch(
          "http://localhost:5000/api/matches/demo/chat",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch chat messages"
          );
        }

        if (!isCancelled) {
          setChatMessages(data.messages || []);
          console.log("Chat history loaded:", data.messages);
        }
      } catch (error) {
        if (!isCancelled) {
          setChatError(error.message);
          console.error("Chat history error:", error);
        }
      }
    };

    loadChat();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  return (
    <div className="app">
      <header className="navbar">
        <h1>Krikbuzz</h1>
        <span>LIVE CRICKET CENTRE</span>

        {token && (
          <button onClick={handleLogout}>
            Logout
          </button>
        )}
      </header>

      <main>
        {/* Login form */}
        {!token && (
          <div className="login-card">
            <h2>Fan Login</h2>

            <form onSubmit={handleLogin}>
              <input
                type="email"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button type="submit">Login</button>

              {loginError && (
                <p style={{ color: "red" }}>
                  {loginError}
                </p>
              )}
            </form>
          </div>
        )}

        <h2>Live Matches</h2>

        {/* Match scoreboard */}
        <div className="match-card">
          {loading ? (
            <p>Loading match details...</p>
          ) : match ? (
            <>
              <p className="live-label">
                ● {match.status.toUpperCase()}
              </p>

              <p>WebSocket: {connectionStatus}</p>

              <h2>
                {match.teamA} vs {match.teamB}
              </h2>

              <p>{match.teamA}</p>

              <h1>
                {match.runs}/{match.wickets}
              </h1>

              <p>
                {Math.floor(match.legalBalls / 6)}.
                {match.legalBalls % 6} Overs
              </p>

              <p>{match.teamB}</p>

              <p>Run Rate: {match.runRate}</p>

              <hr />

              <h3>Recent Balls</h3>

              <div className="recent-balls">
                {recentBalls.length > 0 ? (
                  recentBalls.map((ball) => (
                    <div
                      className="ball-item"
                      key={ball.seq}
                    >
                      {ball.wickets > 0 ? "W" : ball.runs}
                    </div>
                  ))
                ) : (
                  <p>Waiting for deliveries...</p>
                )}
              </div>

              <h3>Latest Delivery</h3>

              {latestBall ? (
                <>
                  <p>
                    Over: {latestBall.over}.{latestBall.ball}
                  </p>

                  <p>Batsman: {latestBall.batsman}</p>
                  <p>Bowler: {latestBall.bowler}</p>
                  <p>Runs: {latestBall.runs}</p>
                  <p>Wickets: {latestBall.wickets}</p>

                  <p>
                    {latestBall.commentary ||
                      "Commentary not available yet"}
                  </p>
                </>
              ) : (
                <p>Waiting for the next delivery...</p>
              )}
            </>
          ) : (
            <p>Unable to load match details.</p>
          )}
        </div>

        {/* Prediction Section */}
        {token && match && (
          <section className="prediction-card">
            <h2>Predict the Over</h2>

            <p>
              Predict how many runs will be scored in an over.
            </p>

            <form onSubmit={handlePrediction}>
              <label htmlFor="prediction-over">
                Over Number
              </label>

              <input
                id="prediction-over"
                type="number"
                min="1"
                value={predictionOver}
                onChange={(e) =>
                  setPredictionOver(e.target.value)
                }
                placeholder="Enter over number"
                required
              />

              <label htmlFor="prediction-bucket">
                Expected Runs
              </label>

              <select
                id="prediction-bucket"
                value={predictionBucket}
                onChange={(e) =>
                  setPredictionBucket(e.target.value)
                }
              >
                <option value="0-5">0–5 runs</option>
                <option value="6-10">6–10 runs</option>
                <option value="11+">11+ runs</option>
              </select>

              <button
                type="submit"
                disabled={submittingPrediction}
              >
                {submittingPrediction
                  ? "Submitting..."
                  : "Submit Prediction"}
              </button>
            </form>

            {predictionMessage && (
              <p>{predictionMessage}</p>
            )}
          </section>
        )}

        {/* Leaderboard Section */}
        <section className="leaderboard-card">
          <h2>🏆 Fan Leaderboard</h2>
          <p>Top fans ranked by prediction points.</p>

          {leaderboardLoading ? (
            <p>Loading leaderboard...</p>
          ) : leaderboardError ? (
            <p style={{ color: "red" }}>
              {leaderboardError}
            </p>
          ) : leaderboard.length > 0 ? (
            <div className="leaderboard-list">
              {leaderboard.map((fan) => (
                <div
                  className="leaderboard-item"
                  key={fan.userId}
                >
                  <span className="leaderboard-rank">
                    #{fan.rank}
                  </span>

                  <strong>{fan.name}</strong>

                  <span className="leaderboard-points">
                    {fan.points} points
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>No leaderboard entries yet. Make a prediction!</p>
          )}
        </section>

        {/* Fan Chat */}
        {token && (
          <section className="chat-card">
            <h2>Fan Chat</h2>
            <p>Discuss the live match with other fans.</p>

            <div className="chat-messages">
              {chatMessages.length > 0 ? (
                chatMessages.map((message, index) => (
                  <div
                    className="chat-message"
                    key={message._id || index}
                  >
                    <strong>
                      {message.userName || "Fan"}
                    </strong>

                    <p>{message.text}</p>

                    <small>
                      {message.createdAt
                        ? new Date(
                            message.createdAt
                          ).toLocaleTimeString()
                        : ""}
                    </small>
                  </div>
                ))
              ) : (
                <p>No messages yet. Start the conversation!</p>
              )}
            </div>

            <form onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Type your message..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength={500}
                disabled={sendingMessage}
              />

              <button
                type="submit"
                disabled={
                  sendingMessage || !chatText.trim()
                }
              >
                {sendingMessage ? "Sending..." : "Send"}
              </button>
            </form>

            {chatError && (
              <p style={{ color: "red" }}>
                {chatError}
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
