import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router"
import { useAuth } from "../hooks/useAuth"
import "../auth.form.scss"

export default function Login() {
    const { user, loading, handleLogin } = useAuth()
    const navigate = useNavigate()
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")

    if (user) return <Navigate to="/home" replace />

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError("")
        try {
            await handleLogin({ email, password })
            navigate("/home")
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to log in. Check your connection and try again.")
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-story">
                <Link className="auth-brand" to="/" aria-label="Prepwise home">
                    <span className="auth-brand-mark">P</span> prepwise<span>.</span>
                </Link>
                <div className="auth-story-content">
                    <span className="auth-kicker"><span /> YOUR NEXT CHAPTER STARTS HERE</span>
                    <h1>Walk into your next interview <em>ready.</em></h1>
                    <p>Get a focused preparation plan built around your experience and the role you want.</p>
                    <div className="auth-story-note">
                        <span className="auth-note-icon">✳</span>
                        <div><strong>Preparation that feels personal.</strong><small>Practice with clarity, not guesswork.</small></div>
                    </div>
                </div>
                <span className="auth-story-footer">A little preparation changes everything.</span>
                <div className="auth-decor auth-decor-one" />
                <div className="auth-decor auth-decor-two" />
            </section>

            <section className="auth-form-side">
                <div className="auth-mobile-brand"><span className="auth-brand-mark">P</span> prepwise<span>.</span></div>
                <div className="auth-card">
                    <span className="auth-kicker">WELCOME BACK</span>
                    <h2>Sign in to your account</h2>
                    <p className="auth-subtitle">Pick up where your preparation left off.</p>

                    <form onSubmit={handleSubmit}>
                        <div className="auth-field">
                            <label htmlFor="email">Email address</label>
                            <input
                                autoComplete="email"
                                id="email"
                                name="email"
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="you@example.com"
                                required
                                type="email"
                                value={email}
                            />
                        </div>
                        <div className="auth-field">
                            <label htmlFor="password">Password</label>
                            <input
                                autoComplete="current-password"
                                id="password"
                                name="password"
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="Enter your password"
                                required
                                type="password"
                                value={password}
                            />
                        </div>
                        <p className="auth-forgot-link"><Link to="/forgot-password">Forgot password?</Link></p>
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        <button className="button auth-submit" disabled={loading} type="submit">
                            {loading ? "Signing you in…" : "Sign in"} <span aria-hidden="true">↗</span>
                        </button>
                    </form>

                    <p className="auth-switch">New to Prepwise? <Link to="/register">Create an account</Link></p>
                    <p className="auth-privacy">Your account is private and secure.</p>
                </div>
            </section>
        </main>
    )
}
