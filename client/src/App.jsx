import { useState, useEffect } from "react";
import "./App.css";

const API = "https://krikbuzz-live-caqb.onrender.com/api";
const WS = "wss://krikbuzz-live-caqb.onrender.com";
function App() {
  const [token, setToken] = useState(() =>
    localStorage.getItem("user")
      ? localStorage.getItem("token") || ""
      : ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [selectedRole, setSelectedRole] = useState("");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const [name, setName] = useState("");
  const [isSignup, setIsSignup] = useState(false);

  const [match, setMatch] = useState(null);
  const [latestBall, setLatestBall] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);
  const [sixAnimation, setSixAnimation] = useState(false);
  const [sixEventId, setSixEventId] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Connecting");

  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [chatError, setChatError] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  const [predictionBucket, setPredictionBucket] = useState("0-5");
  const [predictionOver, setPredictionOver] = useState("");
  const [predictionMessage, setPredictionMessage] = useState("");
  const [submittingPrediction, setSubmittingPrediction] = useState(false);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiError, setAiError] = useState("");
  const [askingAI, setAskingAI] = useState(false);

  // Admin simulation controls
  const [startingSimulation, setStartingSimulation] = useState(false);
  const [simulationMessage, setSimulationMessage] = useState("");
  const [simulationError, setSimulationError] = useState("");

  // Fetch leaderboard
  const fetchLeaderboard = async () => {
    try {
      setLeaderboardLoading(true);
      setLeaderboardError("");

      const response = await fetch(
        `${API}/matches/demo/leaderboard`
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

  // Fetch chat messages
  const fetchChatMessages = async () => {
    const response = await fetch(
      `${API}/matches/demo/chat`,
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

  // Fan/Admin login
  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (!data.user || data.user.role !== selectedRole) {
        throw new Error(
          `This account is not registered as ${selectedRole}.`
        );
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      setToken(data.token);
      setUser(data.user);
      setPassword("");
      setSelectedRole("");
    } catch (error) {
      setLoginError(error.message);
    }
  };

  // Fan signup
  const handleSignup = async (event) => {
    event.preventDefault();
    setLoginError("");

    try {
      const response = await fetch(`${API}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed");
      }

      if (!data.user || data.user.role !== "fan") {
        throw new Error(
          "Fan registration did not return a fan account."
        );
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      setToken(data.token);
      setUser(data.user);
      setName("");
      setPassword("");
      setSelectedRole("");
    } catch (error) {
      setLoginError(error.message);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setSelectedRole("");
    setIsSignup(false);
    setEmail("");
    setPassword("");
    setChatMessages([]);
    setChatText("");
    setChatError("");
    setPredictionMessage("");
    setAiQuestion("");
    setAiAnswer("");
    setAiError("");
  };

  // Send fan chat message
  const handleSendMessage = async (event) => {
    event.preventDefault();

    const messageText = chatText.trim();

    if (!messageText || sendingMessage) return;

    try {
      setSendingMessage(true);
      setChatError("");

      const response = await fetch(
        `${API}/matches/demo/chat`,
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
    } catch (error) {
      setChatError(error.message);
    } finally {
      setSendingMessage(false);
    }
  };

  // Submit prediction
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
        `${API}/matches/demo/prediction`,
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

      await fetchLeaderboard();
    } catch (error) {
      setPredictionMessage(error.message);
    } finally {
      setSubmittingPrediction(false);
    }
  };

  // Ask AI about the match
  const handleAskMatch = async (event) => {
    event.preventDefault();

    const question = aiQuestion.trim();

    if (!question || askingAI) return;

    try {
      setAskingAI(true);
      setAiError("");
      setAiAnswer("");

      const response = await fetch(
        `${API}/matches/demo/ask`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            question
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get an AI answer"
        );
      }

      setAiAnswer(
        data.answer || "No answer was returned."
      );
    } catch (error) {
      setAiError(error.message);
    } finally {
      setAskingAI(false);
    }
  };

  // Start match simulation (Admin only)
  const handleStartSimulation = async () => {
    if (startingSimulation) return;

    try {
      setStartingSimulation(true);
      setSimulationMessage("");
      setSimulationError("");

      const response = await fetch(
        `${API}/matches/demo/simulate`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to start match simulation."
        );
      }

      setSimulationMessage(
        data.message || "Match simulation started successfully."
      );

      // Refresh the displayed match details after the API call.
      const matchResponse = await fetch(`${API}/matches`);
      if (matchResponse.ok) {
        const matches = await matchResponse.json();
        const demoMatch = matches.find((item) => item.matchId === "demo");
        if (demoMatch) setMatch(demoMatch);
      }
    } catch (error) {
      setSimulationError(error.message);
    } finally {
      setStartingSimulation(false);
    }
  };

  // Connect to live match and WebSocket
  useEffect(() => {
    let socket;
    let isCancelled = false;

    const connectToMatch = async () => {
      try {
        const matchResponse = await fetch(`${API}/matches`);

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

        await fetchLeaderboard();

        const ballsResponse = await fetch(
          `${API}/matches/demo/balls?since=0`
        );

        if (!ballsResponse.ok) {
          throw new Error("Failed to fetch ball history");
        }

        const balls = await ballsResponse.json();

        if (isCancelled) return;

        setRecentBalls(balls.slice(-6));

        if (balls.length > 0) {
          setLatestBall(balls[balls.length - 1]);
        }

        const latestSeq =
          balls.length > 0
            ? balls[balls.length - 1].seq
            : 0;

        socket = new WebSocket(
          `${WS}/ws?matchId=demo&since=${latestSeq}`
        );

        socket.onopen = () => {
          setConnectionStatus("Live");
        };

        socket.onmessage = async (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type === "ball") {
              const ball = message.data;
              setLatestBall(ball);

              // Trigger the celebration only when the simulator sends a six.
              if (Number(ball.runs) === 6) {
                setSixEventId((previous) => previous + 1);
                setSixAnimation(true);
                window.setTimeout(() => {
                  setSixAnimation(false);
                }, 1700);
              }

              setRecentBalls((previous) => [
                ...previous,
                message.data
              ].slice(-6));

              const response = await fetch(`${API}/matches`);
              const updatedMatches = await response.json();

              if (updatedMatches.length > 0) {
                setMatch(updatedMatches[0]);
              }

              await fetchLeaderboard();
            }

            if (message.type === "chat") {
              setChatMessages((previous) => {
                const exists = previous.some(
                  (item) => item._id === message.data._id
                );

                return exists
                  ? previous
                  : [...previous, message.data];
              });
            }
          } catch (error) {
            console.error(
              "WebSocket message error:",
              error
            );
          }
        };

        socket.onclose = () => {
          setConnectionStatus("Disconnected");
        };

        socket.onerror = () => {
          setConnectionStatus("Connection error");
        };
      } catch (error) {
        console.error("Match connection error:", error);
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

  // Load chat messages after login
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
          `${API}/matches/demo/chat`,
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
        }
      } catch (error) {
        if (!isCancelled) {
          setChatError(error.message);
        }
      }
    };

    loadChat();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  const overs = match
    ? `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`
    : "0.0";

  // First screen: choose Fan or Admin
  if (!token && !selectedRole) {
    return (
      <div className="auth-page auth-role-page">
        <div className="auth-box">
          <div className="brand auth-brand">
            <span className="brand-icon">K</span>
            <span>
              KRIK<span className="brand-highlight">BUZZ</span>
            </span>
          </div>

          <p className="auth-kicker">
            THE GAME. THE ENERGY. THE MOMENT.
          </p>

          <h1>Welcome to Krikbuzz</h1>

          <p>
            Choose how you want to enter the live cricket centre.
          </p>

          <div className="role-options">
            <button
              type="button"
              className="role-card"
              onClick={() => {
                setSelectedRole("fan");
                setIsSignup(false);
                setLoginError("");
              }}
            >
              <span>🏏</span>
              <h2>I'm a Fan</h2>
              <p>
                Follow live scores, make predictions and chat with fans.
              </p>
              <strong>Continue as Fan →</strong>
            </button>

            <button
              type="button"
              className="role-card"
              onClick={() => {
                setSelectedRole("admin");
                setIsSignup(false);
                setLoginError("");
              }}
            >
              <span>🛡️</span>
              <h2>I'm an Admin</h2>
              <p>
                Sign in to access the administrator area.
              </p>
              <strong>Continue as Admin →</strong>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Separate login pages for Fan and Admin
  if (!token) {
    return (
      <div className="auth-page auth-login-page">
        <div className="auth-box auth-form-box">
          <button
            type="button"
            className="back-button"
            onClick={() => {
              setSelectedRole("");
              setEmail("");
              setPassword("");
              setName("");
              setLoginError("");
              setIsSignup(false);
            }}
          >
            ← Back to role selection
          </button>

          <div className="brand auth-brand">
            <span className="brand-icon">K</span>
            <span>
              KRIK<span className="brand-highlight">BUZZ</span>
            </span>
          </div>

          <p className="auth-kicker">
            {selectedRole === "fan"
              ? "FAN ZONE"
              : "ADMINISTRATION"}
          </p>

          <h1>
            {selectedRole === "fan"
              ? isSignup
                ? "Create your account"
                : "Fan Login"
              : "Admin Login"}
          </h1>

          <p>
            {selectedRole === "fan"
              ? "Sign in to predict, chat and explore the match."
              : "Use your authorised administrator account to continue."}
          </p>

          <form onSubmit={isSignup ? handleSignup : handleLogin}>
            {isSignup && selectedRole === "fan" && (
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                required
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              required
            />

            <button type="submit">
              {isSignup ? "Create Fan Account" : "Login"}
            </button>

            {loginError && (
              <p className="form-error">{loginError}</p>
            )}
          </form>

          {selectedRole === "fan" && (
            <p className="auth-switch">
              {isSignup
                ? "Already have an account?"
                : "New to Krikbuzz?"}

              <button
                type="button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setLoginError("");
                }}
              >
                {isSignup ? "Login" : "Sign up"}
              </button>
            </p>
          )}
        </div>
      </div>
    );
  }

  // Admin dashboard
  if (user?.role === "admin") {
    return (
      <div className="admin-page">
        <header className="navbar">
          <a className="brand" href="#admin-home">
            <span className="brand-icon">K</span>
            <span>
              KRIK<span className="brand-highlight">BUZZ</span>
            </span>
          </a>

          <div className="nav-actions">
            <span className="admin-role-label">
              ADMINISTRATOR
            </span>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <main className="admin-content" id="admin-home">
          <p className="auth-kicker">
            KRIKBUZZ CONTROL CENTRE
          </p>

          <h1>Welcome, {user.name || "Admin"}</h1>

          <p>
            You are signed in with administrator access.
          </p>

          <section className="admin-match-card">
            <h2>Demo match overview</h2>

            {loading ? (
              <p>Loading match details...</p>
            ) : match ? (
              <>
                <p>
                  <strong>{match.teamA}</strong> vs{" "}
                  <strong>{match.teamB}</strong>
                </p>

                <h3>
                  {match.runs}/{match.wickets}
                </h3>

                <p>
                  {overs} overs · Run rate {match.runRate}
                </p>

                <p>Match status: {match.status}</p>

                <div className="admin-simulation-controls">
                  <h3>Match Management</h3>
                  <p>
                    Start the demo match simulator using your administrator access.
                  </p>

                  <button
                    type="button"
                    className="logout-button"
                    onClick={handleStartSimulation}
                    disabled={startingSimulation}
                  >
                    {startingSimulation
                      ? "Starting..."
                      : "▶ Start Simulation"}
                  </button>

                  {simulationMessage && (
                    <p className="admin-note" role="status">
                      {simulationMessage}
                    </p>
                  )}

                  {simulationError && (
                    <p className="form-error" role="alert">
                      {simulationError}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p>Unable to load match details.</p>
            )}
          </section>
        </main>
      </div>
    );
  }  // Fan dashboard
  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">K</span>
          <span>
            KRIK<span className="brand-highlight">BUZZ</span>
          </span>
        </a>

        <nav className="nav-links">
          <a className="active" href="#live">Live Scores</a>
          <a href="#match-centre">Match Centre</a>
          <a href="#fan-zone">Fan Zone</a>
          <a href="#ai-assistant">AI Assistant</a>
        </nav>

        <div className="nav-actions">
          <span className="nav-live">
            <i /> LIVE NOW
          </span>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="page-container" id="home">
        {/* Hero banner */}
        <section className="hero-banner">
          {sixAnimation && (
            <div className="six-celebration" key={sixEventId} aria-live="polite">
              <span className="six-ball" aria-hidden="true">🏏</span>
              <strong>SIX!</strong>
              <span className="six-caption">WHAT A SHOT</span>
            </div>
          )}
          <div className="hero-content">
            <span className="eyebrow">
              THE GAME. THE ENERGY. THE MOMENT.
            </span>

            <h1>
              Every ball.
              <br />
              <span>Every heartbeat.</span>
            </h1>

            <p>
              Your front-row seat to the action.
              Follow the match, make predictions and join the fans.
            </p>

            <a href="#live" className="hero-button">
              Explore live match <span>↗</span>
            </a>
          </div>

          {sixAnimation && (
            <div
              key={sixEventId}
              className="six-celebration"
              role="status"
              aria-live="polite"
            >
              <span className="six-ball">🏏</span>
              <strong>SIX!</strong>
              <span className="six-caption">WHAT A SHOT</span>
            </div>
          )}

          <div className="hero-image-caption">
            <span>01 / LIVE CRICKET EXPERIENCE</span>
            <span>MADE FOR THE FANS</span>
          </div>
        </section>

        {/* Match ticker */}
        <section className="match-ticker" id="live">
          <div className="ticker-heading">
            <span className="section-kicker">
              MATCH CENTRE
            </span>
            <h2>On the field</h2>
          </div>

          {loading ? (
            <div className="ticker-card">
              Loading match details...
            </div>
          ) : match ? (
            <div className="ticker-card">
              <div className="ticker-top">
                <span className="live-pill">
                  <i /> {match.status.toUpperCase()}
                </span>

                <span className="connection-label">
                  ● {connectionStatus}
                </span>

                <span className="match-number">
                  MATCH 01 · DEMO
                </span>
              </div>

              <div className="score-layout">
                <div className="team-block team-block-india">
                  <img
                    className="team-group-image team-group-image-india"
                    src="/images/india-team.webp"
                    alt="India cricket team"
                    aria-hidden="true"
                  />
                  <img
                    className="team-player team-player-india"
                    src="/images/india-player.png"
                    alt="Indian cricket player"
                  />
                  <div className="team-emblem">
                    {match.teamA?.slice(0, 1)}
                  </div>
                  <span>{match.teamA}</span>
                </div>

                <div className="score-block">
                  <strong>
                    {match.runs}/{match.wickets}
                  </strong>
                  <span>{overs} Overs</span>
                  <small>Run rate {match.runRate}</small>
                </div>

                <div className="team-block team-block-australia">
                  <img
                    className="team-group-image team-group-image-australia"
                    src="/images/australia-team.webp"
                    alt="Australia cricket team"
                    aria-hidden="true"
                  />
                  <img
                    className="team-player team-player-australia"
                    src="/images/australia-player.png"
                    alt="Australian cricket player"
                  />
                  <div className="team-emblem team-emblem-alt">
                    {match.teamB?.slice(0, 1)}
                  </div>
                  <span>{match.teamB}</span>
                </div>
              </div>

              <div className="ticker-bottom">
                <span>LIVE SCORE UPDATES</span>
                <span>Powered by Krikbuzz Live Engine</span>
              </div>
            </div>
          ) : (
            <div className="ticker-card">
              Unable to load match details.
            </div>
          )}
        </section>

        {/* Main dashboard */}
        <section
          className="dashboard-grid"
          id="match-centre"
        >
          <div className="main-column">
            <div className="section-heading">
              <div>
                <span className="section-kicker">
                  BALL BY BALL
                </span>
                <h2>Match in motion</h2>
              </div>

              <span className="live-indicator">
                <i /> UPDATING LIVE
              </span>
            </div>

            {/* Recent deliveries */}
            <div className="panel delivery-panel">
              <div className="panel-heading">
                <h3>Recent deliveries</h3>
                <span>LAST 6 BALLS</span>
              </div>

              <div className="recent-balls">
                {recentBalls.length > 0 ? (
                  recentBalls.map((ball) => (
                    <div
                      className={`ball-item ${
                        ball.wickets > 0
                          ? "wicket-ball"
                          : ""
                      }`}
                      key={ball.seq}
                    >
                      {ball.wickets > 0
                        ? "W"
                        : ball.runs}
                    </div>
                  ))
                ) : (
                  <p>Waiting for deliveries...</p>
                )}
              </div>

              <div className="delivery-divider" />

              <div className="panel-heading">
                <h3>Latest delivery</h3>

                <span>
                  {latestBall
                    ? `OVER ${latestBall.over}.${latestBall.ball}`
                    : "WAITING"}
                </span>
              </div>

              {latestBall ? (
                <div className="latest-delivery">
                  <div className="delivery-result">
                    {latestBall.wickets > 0
                      ? "W"
                      : latestBall.runs}
                  </div>

                  <div>
                    <strong>
                      {latestBall.wickets > 0
                        ? "WICKET!"
                        : `${latestBall.runs} RUNS`}
                    </strong>

                    <p>
                      {latestBall.batsman} · {latestBall.bowler}
                    </p>

                    <small>
                      {latestBall.commentary ||
                        "Commentary not available yet"}
                    </small>
                  </div>
                </div>
              ) : (
                <p>Waiting for the next delivery...</p>
              )}
            </div>

            {/* AI assistant */}
            <section
              className="ai-feature-card"
              id="ai-assistant"
            >
              <div className="ai-feature-top">
                <span className="ai-icon">✦</span>
                <span>INTELLIGENCE MEETS CRICKET</span>
              </div>

              <h2>
                Cricket, explained
                <br />
                by <span>AI.</span>
              </h2>

              <p>
                Have a question about the match? Ask your AI cricket
                assistant for answers based on live match data.
              </p>

              {token ? (
                <>
                  <div className="ai-suggestions">
                    {[
                      "What is the current score?",
                      "What is the current run rate?",
                      "Who scored the most recent runs?",
                      "Summarize the recent deliveries."
                    ].map((question) => (
                      <button
                        type="button"
                        key={question}
                        onClick={() => {
                          setAiQuestion(question);
                          setAiAnswer("");
                          setAiError("");
                        }}
                      >
                        {question}
                      </button>
                    ))}
                  </div>

                  <form
                    className="ai-form"
                    onSubmit={handleAskMatch}
                  >
                    <input
                      value={aiQuestion}
                      onChange={(e) =>
                        setAiQuestion(e.target.value)
                      }
                      placeholder="Ask anything about this match..."
                      maxLength={500}
                      disabled={askingAI}
                      required
                    />

                    <button
                      type="submit"
                      disabled={
                        askingAI || !aiQuestion.trim()
                      }
                    >
                      {askingAI ? "Thinking..." : "Ask AI ↗"}
                    </button>
                  </form>

                  {aiError && (
                    <p className="form-error">{aiError}</p>
                  )}

                  {aiAnswer && (
                    <div className="ai-answer">
                      <strong>✦ Gemini says</strong>
                      <p>{aiAnswer}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="login-hint">
                  Log in to ask questions about the live match.
                </p>
              )}
            </section>
          </div>

          {/* Right column */}
          <aside className="side-column" id="fan-zone">
            {/* Prediction */}
            {token && user?.role === "fan" && match && (
              <section className="panel prediction-card">
                <span className="section-kicker">
                  MAKE YOUR CALL
                </span>

                <h2>Predict the over.</h2>

                <p>
                  How many runs will be scored in an over?
                </p>

                <form onSubmit={handlePrediction}>
                  <label htmlFor="prediction-over">
                    Over number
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
                    Expected runs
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
                      : "Lock my prediction ↗"}
                  </button>
                </form>

                {predictionMessage && (
                  <p className="feedback-message">
                    {predictionMessage}
                  </p>
                )}
              </section>
            )}

            {/* Leaderboard */}
            <section className="panel leaderboard-card">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">
                    FAN POWER
                  </span>
                  <h3>Leaderboard</h3>
                </div>

                <span className="trophy-icon">♛</span>
              </div>

              <p className="panel-description">
                Top fans ranked by prediction points.
              </p>

              {leaderboardLoading ? (
                <p>Loading leaderboard...</p>
              ) : leaderboardError ? (
                <p className="form-error">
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
                        {String(fan.rank).padStart(2, "0")}
                      </span>

                      <strong>{fan.name}</strong>

                      <span className="leaderboard-points">
                        {fan.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  No leaderboard entries yet. Make a prediction!
                </p>
              )}
            </section>

            {/* Fan chat */}
            {token && (
              <section className="panel chat-card">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">
                      THE FAN STANDS
                    </span>
                    <h3>Fan conversation</h3>
                  </div>

                  <span className="chat-live">LIVE</span>
                </div>

                <p className="panel-description">
                  Talk cricket with the community.
                </p>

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
                    <p>
                      No messages yet. Start the conversation!
                    </p>
                  )}
                </div>

                <form onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    placeholder="Share your thoughts..."
                    value={chatText}
                    onChange={(e) =>
                      setChatText(e.target.value)
                    }
                    maxLength={500}
                    disabled={sendingMessage}
                  />

                  <button
                    type="submit"
                    disabled={
                      sendingMessage || !chatText.trim()
                    }
                  >
                    {sendingMessage ? "..." : "Send ↗"}
                  </button>
                </form>

                {chatError && (
                  <p className="form-error">{chatError}</p>
                )}
              </section>
            )}
          </aside>
        </section>

        {/* Footer */}
        <footer className="site-footer">
          <a className="brand" href="#home">
            <span className="brand-icon">K</span>
            <span>
              KRIK<span className="brand-highlight">BUZZ</span>
            </span>
          </a>

          <p>Built for the love of cricket.</p>

          <span>© 2026 KRIKBUZZ LIVE</span>
        </footer>
      </main>
    </div>
  );
}

export default App;