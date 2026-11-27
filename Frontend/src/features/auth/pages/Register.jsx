import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router"
import { useAuth } from "../hooks/useAuth"
import "../auth.form.scss"

export default function Register() {
    const {
        user,
        loading,
        requestRegistrationCode,
        handleRegister,
        handleResendVerificationCode
    } = useAuth()
    const navigate = useNavigate()
    const [username, setUsername] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [code, setCode] = useState("")
    const [codeSent, setCodeSent] = useState(false)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")

    if (user) return <Navigate to="/home" replace />

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError("")
        setNotice("")
        try {
            if (!codeSent) {
                const result = await requestRegistrationCode({
                    username: username.trim(),
                    email: email.trim(),
                    password
                })
                setPassword("")
                setCodeSent(true)
                setNotice(result.message)
                return
            }

            await handleRegister({ email: email.trim(), code: code.trim() })
            navigate("/home", { replace: true })
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to create your account. Please try again.")
        }
    }

    const handleResendCode = async () => {
        setError("")
        setNotice("")
        try {
            const result = await handleResendVerificationCode({ email: email.trim() })
            setNotice(result.message)
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to resend the code. Please try again.")
        }
    }

    const returnToDetails = () => {
        setCodeSent(false)
        setCode("")
        setError("")
        setNotice("")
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
                    <p className="auth-subtitle">
                        {codeSent
                            ? `Enter the 6-digit code sent to ${email}. It expires in 2 minutes.`
                            : "Your interview prep space is just a few details away."}
                    </p>

                    <form onSubmit={handleSubmit}>
                        {!codeSent ? (
                            <>
                                <div className="auth-field">
                                    <label htmlFor="username">Your name</label>
                                    <input
                                        autoComplete="name"
                                        id="username"
                                        maxLength={50}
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
                                        minLength={8}
                                        maxLength={72}
                                        name="password"
                                        onChange={(event) => setPassword(event.target.value)}
                                        placeholder="At least 8 characters"
                                        required
                                        type="password"
                                        value={password}
                                    />
                                </div>
                            </>
                        ) : (
                            <div className="auth-field">
                                <label htmlFor="verification-code">Email verification code</label>
                                <input
                                    autoComplete="one-time-code"
                                    id="verification-code"
                                    inputMode="numeric"
                                    maxLength={6}
                                    name="verification-code"
                                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                    pattern="[0-9]{6}"
                                    placeholder="000000"
                                    required
                                    type="text"
                                    value={code}
                                />
                            </div>
                        )}
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        {notice && <p className="auth-form-note" role="status">{notice}</p>}
                        <button className="button auth-submit" disabled={loading} type="submit">
                            {loading
                                ? (codeSent ? "Verifying code…" : "Sending code…")
                                : (codeSent ? "Verify email" : "Send verification code")}
                            <span aria-hidden="true">↗</span>
                        </button>
                    </form>

                    {codeSent && (
                        <div className="auth-code-actions">
                            <button className="auth-text-button" disabled={loading} onClick={handleResendCode} type="button">
                                Resend verification code
                            </button>
                            <button className="auth-text-button" disabled={loading} onClick={returnToDetails} type="button">
                                Change registration details
                            </button>
                        </div>
                    )}
                    <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
                    <p className="auth-privacy">Your account is private and secure.</p>
                </div>
            </section>
        </main>
    )
}
