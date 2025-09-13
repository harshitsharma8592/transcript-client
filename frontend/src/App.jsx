import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const COLORS = [
  "#8884d8",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#AA336A",
  "#0088FE",
  "#FF1493",
];
const SENTIMENT_COLORS = {
  positive: "#00C49F",
  negative: "#FF8042",
  neutral: "#8884d8",
};

const Sidebar = ({ onDashboardClick, onLogout }) => (
  <aside className="sidebar">
    <div className="sidebar-title">
      <span role="img" aria-label="dashboard" style={{ fontSize: 32 }}>
        📊
      </span>
      <h2>Dashboard</h2>
    </div>
    <nav>
      <ul>
        <li>
          <button className="sidebar-link active" onClick={onDashboardClick}>
            Dashboard
          </button>
        </li>
      </ul>
    </nav>
    <div className="sidebar-footer">
      <button className="logout-btn" onClick={onLogout}>
        Log Out
      </button>
    </div>
  </aside>
);

function getMajoritySentiment(videos) {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  videos.forEach((v) => {
    if (v.overallSentiment === "positive") counts.positive++;
    else if (v.overallSentiment === "negative") counts.negative++;
    else if (v.overallSentiment === "neutral") counts.neutral++;
  });
  const max = Math.max(counts.positive, counts.neutral, counts.negative);
  if (max === 0) return "N/A";
  if (counts.positive === max) return "Positive";
  if (counts.negative === max) return "Negative";
  return "Neutral";
}

const VideoCard = ({ video, onToggleDetails }) => {
  return (
    <div className="video-card">
      <div className="video-card-header">
        <h4>{video.channelName || "Unknown Channel"}</h4>
        <span className={`sentiment-badge ${video.overallSentiment}`}>
          {video.overallSentiment}
        </span>
      </div>
      <div className="video-card-body">
        <p className="video-url">{video.youtubeUrl}</p>
        <p className="video-language">Language: {video.language}</p>
        <p className="video-date">
          Added: {new Date(video.createdAt).toLocaleDateString()}
        </p>
      </div>
      <div className="video-card-footer">
        <button
          className="details-btn"
          onClick={() => onToggleDetails(video._id)}
        >
          Show Details
        </button>
      </div>
    </div>
  );
};

const VideoDetails = ({ video, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");

  if (!video) return null;

  // Word search logic for segments and transcript
  const word = searchTerm.trim().toLowerCase();
  const segMatches = (video.segments || []).filter(
    (seg) => seg.text && seg.text.toLowerCase().includes(word)
  );
  const transcriptMatch =
    video.transcriptText && video.transcriptText.toLowerCase().includes(word)
      ? [{ text: video.transcriptText, sentiment: video.overallSentiment }]
      : [];
  const allMatches = word ? [...segMatches, ...transcriptMatch] : [];
  let pos = 0,
    neg = 0,
    neu = 0;
  allMatches.forEach((m) => {
    if (m.sentiment === "positive") pos++;
    else if (m.sentiment === "negative") neg++;
    else neu++;
  });

  return (
    <div className="video-details">
      <div className="details-header">
        <h3>Video Details</h3>
        <button className="close-btn" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="details-content">
        <div className="details-row">
          <span className="details-label">Channel:</span>
          <span className="details-value">{video.channelName}</span>
        </div>
        <div className="details-row">
          <span className="details-label">URL:</span>
          <span className="details-value">
            <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer">
              {video.youtubeUrl}
            </a>
          </span>
        </div>
        <div className="details-row">
          <span className="details-label">Language:</span>
          <span className="details-value">{video.language}</span>
        </div>
        <div className="details-row">
          <span className="details-label">Sentiment:</span>
          <span className={`details-value ${video.overallSentiment}`}>
            {video.overallSentiment}
          </span>
        </div>
        <div className="details-row">
          <span className="details-label">Date Added:</span>
          <span className="details-value">
            {new Date(video.createdAt).toLocaleString()}
          </span>
        </div>

        <div className="transcript-section">
          <h4>Transcript Segments</h4>

          {/* Add search input */}
          <div className="video-word-search">
            <input
              className="word-search-input"
              type="text"
              placeholder="Search word in transcript..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {word && (
  <div className="word-search-summary">
    Found <b>{allMatches.length}</b> occurrence{allMatches.length !== 1 ? "s" : ""} of "<b>{searchTerm}</b>"
    <div className="sentiment-breakdown">
      <span className="positive">Positive: {pos}</span>
      <span className="neutral">Neutral: {neu}</span>
      <span className="negative">Negative: {neg}</span>
    </div>
  </div>
)}


          <div className="segments-container">
            {(word ? segMatches : video.segments || []).map((segment, index) => (
              <div key={index} className={`segment-item ${segment.sentiment}`}>
                <div className="segment-time">
                  {segment.startTime} - {segment.endTime}
                </div>
                <div className="segment-text">{segment.text}</div>
                <div className="segment-sentiment">{segment.sentiment}</div>
              </div>
            ))}
            {word && segMatches.length === 0 && (
              <div className="no-words">No matching segments found.</div>
            )}
          </div>

          {word && transcriptMatch.length > 0 && (
            <div className="mt-2">
              <div className="segment-item neutral">
                <div className="segment-text">{video.transcriptText}</div>
                <div className="segment-sentiment">{video.overallSentiment}</div>
              </div>
            </div>
          )}
        </div>

        <div className="full-transcript">
          <h4>Full Transcript</h4>
          <div className="transcript-text">{video.transcriptText}</div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [data, setData] = useState(null);
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState("");
  const [searchWord, setSearchWord] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/videos")
      .then((res) => {
        setData(res.data);
        setVideos(res.data.videos || []);
      })
      .catch(() => setError("Failed to fetch data. Please check your server."));
  }, []);

  useEffect(() => {
    if (!data || !searchWord.trim()) {
      setSearchResult(null);
      return;
    }
    const word = searchWord.trim().toLowerCase();
    let positive = 0,
      negative = 0,
      neutral = 0,
      total = 0;

    if (data.segments) {
      data.segments.flat().forEach((seg) => {
        if (seg.text && seg.text.toLowerCase().includes(word)) {
          total++;
          if (seg.sentiment === "positive") positive++;
          else if (seg.sentiment === "negative") negative++;
          else if (seg.sentiment === "neutral") neutral++;
        }
      });
    }

    if (data.videos) {
      data.videos.forEach((video) => {
        if (
          video.transcriptText &&
          video.transcriptText.toLowerCase().includes(word)
        ) {
          total++;
          if (video.overallSentiment === "positive") positive++;
          else if (video.overallSentiment === "negative") negative++;
          else if (video.overallSentiment === "neutral") neutral++;
        }
      });
    }

    setSearchResult({ word, total, positive, negative, neutral });
  }, [searchWord, data]);

  const toggleVideoDetails = (videoId) => {
    const video = videos.find((v) => v._id === videoId);
    setSelectedVideo(video);
    setShowDetails(true);
  };

  const handleDashboardClick = () => {
    window.location.reload();
  };
  const handleLogout = () => {
    window.location.reload();
  };

  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="loading">Loading...</div>;

  const totalVideos = data.totalVideos;
  const sentiment = data.sentimentCount || {};
  const channels = data.channelCounts || {};
  const langCount = data.totalLanguages || 0;

  const pieData = Object.entries(sentiment).map(([k, v]) => ({
    name: k,
    value: v,
  }));
  const barData = Object.entries(channels).map(([k, v]) => ({
    name: k,
    count: v,
  }));

  // Calculate majority sentiment for display
  const avgSentiment = getMajoritySentiment(videos);

  return (
    <div className="layout">
      <Sidebar
        onDashboardClick={handleDashboardClick}
        onLogout={handleLogout}
      />
      <div className="main-area">
        <header className="main-header">
          <h1>
            <span className="yt-gradient">YouTube Video Transcription</span>
          </h1>
        </header>
        <div className="main-content">
          <div className="stats">
            <div className="card">
              <h3>Total Videos</h3>
              <p>{totalVideos}</p>
              <div className="card-footer">Analyzed</div>
            </div>
            <div className="card">
              <h3>Languages</h3>
              <p>{langCount}</p>
              <div className="card-footer">Detected</div>
            </div>
            <div className="card">
              <h3>Channels</h3>
              <p>{Object.keys(channels).length}</p>
              <div className="card-footer">Tracked</div>
            </div>
            <div className="card">
              <h3>Avg. Sentiment</h3>
              <p>{avgSentiment}</p>
              <div className="card-footer">Score</div>
            </div>
          </div>
          <div className="chart-row">
            <div className="chart-container">
              <h3>Sentiment Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} videos`, "Count"]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-container">
              <h3>Videos Per Channel</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  layout="vertical"
                  data={barData}
                  margin={{
                    top: 20,
                    right: 30,
                    left: 100,
                    bottom: 20,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={120}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="count"
                    name="Video Count"
                    fill="#8884d8"
                    radius={[0, 4, 4, 0]}
                  >
                    {barData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="word-sentiment-section">
            <h3 className="word-sentiment-title">Word Sentiment Search</h3>
            <input
              className="word-search-input"
              type="text"
              placeholder="Type a word to analyze sentiment..."
              value={searchWord}
              onChange={(e) => setSearchWord(e.target.value)}
            />
            {searchResult && (
              <div className="word-search-result">
                <div className="word-search-word">
                  <span>Word:</span> <b>{searchResult.word}</b>
                </div>
                <div className="word-search-counts">
                  <span style={{ color: SENTIMENT_COLORS.positive }}>
                    Positive: {searchResult.positive}
                  </span>
                  <span style={{ color: SENTIMENT_COLORS.negative }}>
                    Negative: {searchResult.negative}
                  </span>
                  <span style={{ color: SENTIMENT_COLORS.neutral }}>
                    Neutral: {searchResult.neutral}
                  </span>
                  <span style={{ color: "#1a237e", fontWeight: 700 }}>
                    Total: {searchResult.total}
                  </span>
                </div>
                {searchResult.total === 0 && (
                  <div className="no-words">
                    No occurrences found for this word.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="videos-section">
            <h3 className="section-title">All Video Transcripts</h3>
            <div className="videos-grid">
              {videos.map((video) => (
                <VideoCard
                  key={video._id}
                  video={video}
                  onToggleDetails={toggleVideoDetails}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="footer">
          <p>Last updated: {new Date().toLocaleString()}</p>
        </div>
      </div>

      {showDetails && (
        <VideoDetails
          video={selectedVideo}
          onClose={() => setShowDetails(false)}
        />
      )}
    </div>
  );
};

export default App;