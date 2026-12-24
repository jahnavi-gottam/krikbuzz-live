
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
          body: JSON.stringify({
            email,
            password
          })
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
  };

  // Fetch match data and connect WebSocket
  useEffect(() => {
    let socket;
    let isCancelled = false;

    const connectToMatch = async () => {
      try {
        // Step 1: Fetch initial scoreboard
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

        // Step 2: Fetch ball history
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

        // Step 3: Connect WebSocket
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

              setRecentBalls((previousBalls) => {
                return [...previousBalls, message.data].slice(-6);
              });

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

              <button type="submit">
                Login
              </button>

              {loginError && (
                <p style={{ color: "red" }}>
                  {loginError}
                </p>
              )}
            </form>
          </div>
        )}

        <h2>Live Matches</h2>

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

                  <p>
                    Batsman: {latestBall.batsman}
                  </p>

                  <p>
                    Bowler: {latestBall.bowler}
                  </p>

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
      </main>
    </div>
  );
}

export default App;
