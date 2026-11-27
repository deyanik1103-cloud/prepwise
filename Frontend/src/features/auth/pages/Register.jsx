import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router"
import { useAuth } from "../hooks/useAuth"
import "../auth.form.scss"

export default function Register() {
    const { user, loading, handleRegister } = useAuth()
    const navigate = useNavigate()
    const [username, setUsername] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")

    if (user) return <Navigate to="/home" replace />

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError("")
        try {
            await handleRegister({ username: username.trim(), email: email.trim(), password })
            navigate("/home")
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to create your account. Please try again.")
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-story">
                <Link className="auth-brand" to="/" aria-label="Prepwise home">
                    <span className="auth-brand-mark">P</span> prepwise<span>.</span>
                </Link>
                <div className="auth-story-content">
                    <span className="auth-kicker"><span /> A BETTER WAY TO GET READY</span>
                    <h1>Your experience deserves to <em>shine.</em></h1>
                    <p>Bring your resume and the role. We'll help you turn them into a practical plan for your next conversation.</p>
                    <div className="auth-story-note">
                        <span className="auth-note-icon">✳</span>
                        <div><strong>Start with what you already know.</strong><small>Build confidence one question at a time.</small></div>
                    </div>
                </div>
                <span className="auth-story-footer">Make your next move with confidence.</span>
                <div className="auth-decor auth-decor-one" />
                <div className="auth-decor auth-decor-two" />
            </section>

            <section className="auth-form-side">
                <div className="auth-mobile-brand"><span className="auth-brand-mark">P</span> prepwise<span>.</span></div>
                <div className="auth-card">
                    <span className="auth-kicker">GET STARTED</span>
                    <h2>Create your account</h2>
                    <p className="auth-subtitle">Your interview prep space is just a few details away.</p>

                    <form onSubmit={handleSubmit}>
                        <div className="auth-field">
                            <label htmlFor="username">Your name</label>
                            <input
                                autoComplete="name"
                                id="username"
                                name="username"
                                onChange={(event) => setUsername(event.target.value)}
                                placeholder="How should we address you?"
                                required
                                type="text"
                                value={username}
                            />
                        </div>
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
                                autoComplete="new-password"
                                id="password"
                                name="password"
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="Choose a password"
                                required
                                type="password"
                                value={password}
                            />
                        </div>
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        <button className="button auth-submit" disabled={loading} type="submit">
                            {loading ? "Creating your account…" : "Create account"} <span aria-hidden="true">↗</span>
                        </button>
                    </form>

                    <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
                    <p className="auth-privacy">Your account is private and secure.</p>
                </div>
            </section>
        </main>
    )
}
