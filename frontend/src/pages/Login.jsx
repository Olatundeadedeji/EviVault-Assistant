import { useState } from "react";
import { Link } from "react-router-dom";
import { login } from "../api";

export default function Login({ onAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      onAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-split">
      <div className="login-form-side">
        <div className="login-form-inner">
          <div className="login-brand">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="8" fill="#1a1a2e" />
              <path d="M10 18L16 12L22 18L16 24Z" fill="#64ffda" />
              <path d="M18 14L24 8L30 14L24 20Z" fill="#64ffda" opacity="0.5" />
            </svg>
            <span>EviVault</span>
          </div>
          <h2>Welcome back</h2>
          <p className="login-subtitle">Sign in to access your document intelligence workspace</p>

          <form onSubmit={handleSubmit}>
            {error && <div className="error-msg">{error}</div>}
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        
        </div>
      </div>

      <div className="login-hero-side">
        <div className="login-hero-content">
          <div className="hero-illustration">
            <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-svg">
              {/* Floating document nodes */}
              <rect x="60" y="80" width="70" height="90" rx="8" fill="rgba(100,255,218,0.15)" stroke="#64ffda" strokeWidth="1.5" />
              <line x1="72" y1="100" x2="118" y2="100" stroke="#64ffda" strokeWidth="2" opacity="0.6" />
              <line x1="72" y1="112" x2="110" y2="112" stroke="#64ffda" strokeWidth="2" opacity="0.4" />
              <line x1="72" y1="124" x2="115" y2="124" stroke="#64ffda" strokeWidth="2" opacity="0.3" />
              <line x1="72" y1="136" x2="100" y2="136" stroke="#64ffda" strokeWidth="2" opacity="0.2" />

              <rect x="270" y="50" width="70" height="90" rx="8" fill="rgba(100,255,218,0.15)" stroke="#64ffda" strokeWidth="1.5" />
              <line x1="282" y1="70" x2="328" y2="70" stroke="#64ffda" strokeWidth="2" opacity="0.6" />
              <line x1="282" y1="82" x2="320" y2="82" stroke="#64ffda" strokeWidth="2" opacity="0.4" />
              <line x1="282" y1="94" x2="325" y2="94" stroke="#64ffda" strokeWidth="2" opacity="0.3" />

              <rect x="250" y="260" width="70" height="90" rx="8" fill="rgba(100,255,218,0.15)" stroke="#64ffda" strokeWidth="1.5" />
              <line x1="262" y1="280" x2="308" y2="280" stroke="#64ffda" strokeWidth="2" opacity="0.6" />
              <line x1="262" y1="292" x2="300" y2="292" stroke="#64ffda" strokeWidth="2" opacity="0.4" />
              <line x1="262" y1="304" x2="305" y2="304" stroke="#64ffda" strokeWidth="2" opacity="0.3" />

              {/* Central brain/hub */}
              <circle cx="200" cy="200" r="45" fill="rgba(100,255,218,0.1)" stroke="#64ffda" strokeWidth="2" />
              <circle cx="200" cy="200" r="30" fill="rgba(100,255,218,0.15)" stroke="#64ffda" strokeWidth="1.5" />
              <circle cx="200" cy="200" r="12" fill="#64ffda" opacity="0.6" />

              {/* Connection lines */}
              <line x1="130" y1="125" x2="170" y2="185" stroke="#64ffda" strokeWidth="1" opacity="0.4" strokeDasharray="4 4" />
              <line x1="270" y1="95" x2="230" y2="175" stroke="#64ffda" strokeWidth="1" opacity="0.4" strokeDasharray="4 4" />
              <line x1="250" y1="305" x2="225" y2="230" stroke="#64ffda" strokeWidth="1" opacity="0.4" strokeDasharray="4 4" />

              {/* Floating particles */}
              <circle cx="150" cy="50" r="3" fill="#64ffda" opacity="0.5">
                <animate attributeName="opacity" values="0.3;0.8;0.3" dur="3s" repeatCount="indefinite" />
              </circle>
              <circle cx="350" cy="180" r="2.5" fill="#64ffda" opacity="0.4">
                <animate attributeName="opacity" values="0.2;0.7;0.2" dur="4s" repeatCount="indefinite" />
              </circle>
              <circle cx="80" cy="280" r="3.5" fill="#64ffda" opacity="0.3">
                <animate attributeName="opacity" values="0.1;0.6;0.1" dur="3.5s" repeatCount="indefinite" />
              </circle>
              <circle cx="320" cy="350" r="2" fill="#64ffda" opacity="0.5">
                <animate attributeName="opacity" values="0.3;0.9;0.3" dur="2.5s" repeatCount="indefinite" />
              </circle>
              <circle cx="50" cy="200" r="2" fill="#64ffda" opacity="0.4">
                <animate attributeName="opacity" values="0.2;0.8;0.2" dur="3.8s" repeatCount="indefinite" />
              </circle>

              {/* Shield / vault icon in center */}
              <path d="M195 192 L200 188 L205 192 L205 202 C205 206 200 210 200 210 C200 210 195 206 195 202Z" fill="#64ffda" opacity="0.8" />

              {/* Orbiting ring */}
              <ellipse cx="200" cy="200" rx="70" ry="25" fill="none" stroke="#64ffda" strokeWidth="0.8" opacity="0.2" transform="rotate(-20 200 200)" />
              <ellipse cx="200" cy="200" rx="70" ry="25" fill="none" stroke="#64ffda" strokeWidth="0.8" opacity="0.15" transform="rotate(40 200 200)" />
            </svg>
          </div>
          <h3>Document Intelligence, Secured</h3>
          <p>Upload research documents, ask questions in natural language, and get AI-powered answers with full source citations and evidence trails.</p>
          <div className="hero-features">
            <div className="hero-feature">
              <span className="hero-feature-icon">&#x1F50D;</span>
              <span>RAG-Powered Search</span>
            </div>
            <div className="hero-feature">
              <span className="hero-feature-icon">&#x1F4CE;</span>
              <span>Source Citations</span>
            </div>
            <div className="hero-feature">
              <span className="hero-feature-icon">&#x1F6E1;</span>
              <span>Evidence Vault</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
