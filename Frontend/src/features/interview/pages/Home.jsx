import { useState } from "react"
import { useNavigate } from "react-router"
import { useAuth } from "../../auth/hooks/useAuth"
import { generateInterviewReport, generateTargetedResume } from "../services/interview.api"
import "./Home.scss"

const MAX_FILE_SIZE = 3 * 1024 * 1024

function getErrorMessage(error) {
    return error.response?.data?.message || "We couldn't generate your report. Please try again."
}

async function getResumeErrorMessage(error) {
    const responseData = error.response?.data
    if (responseData instanceof Blob) {
        try {
            const payload = JSON.parse(await responseData.text())
            if (typeof payload.message === "string") return payload.message
        } catch {
            return "We couldn't generate your targeted resume. Please try again."
        }
    }
    return responseData?.message || "We couldn't generate your targeted resume. Please try again."
}

function QuestionCard({ item, index }) {
    return (
        <article className="question-card">
            <div className="question-number">{String(index + 1).padStart(2, "0")}</div>
            <div>
                <h3>{item.question}</h3>
                {item.intention && <p className="question-intention">{item.intention}</p>}
                {item.answer && (
                    <div className="answer-block">
                        <span className="eyebrow">HOW TO APPROACH IT</span>
                        <p>{item.answer}</p>
                    </div>
                )}
            </div>
        </article>
    )
}

function ReportResults({ report, onReset }) {
    const score = Number.isFinite(Number(report.matchScore))
        ? Math.max(0, Math.min(100, Number(report.matchScore)))
        : null

    return (
        <section className="report-section" id="report" aria-labelledby="report-title">
            <div className="report-heading">
                <div>
                    <span className="eyebrow">YOUR PERSONALIZED REVIEW</span>
                    <h2 id="report-title">Your interview prep report</h2>
                </div>
                <button className="button button-quiet" onClick={onReset} type="button">
                    Start a new review
                </button>
            </div>

            {score !== null && (
                <div className="score-card">
                    <div className="score-ring" style={{ "--score": `${score}%` }}>
                        <span>{score}<small>/100</small></span>
                    </div>
                    <div>
                        <span className="eyebrow">ROLE ALIGNMENT</span>
                        <h3>{score >= 80 ? "Strong alignment" : score >= 60 ? "Good starting point" : "Room to strengthen your fit"}</h3>
                        <p>This score reflects how closely your experience matches the role description.</p>
                    </div>
                </div>
            )}

            <div className="report-grid">
                <section className="report-card" id="technical-questions">
                    <div className="report-card-heading">
                        <span className="report-icon report-icon-blue">01</span>
                        <div>
                            <span className="eyebrow">PRACTICE</span>
                            <h3>Technical questions</h3>
                        </div>
                    </div>
                    {report.technicalQuestions?.length ? report.technicalQuestions.map((item, index) => (
                        <QuestionCard item={item} index={index} key={`technical-${index}`} />
                    )) : <p className="empty-note">No technical questions were included in this report.</p>}
                </section>

                <section className="report-card" id="behavioral-questions">
                    <div className="report-card-heading">
                        <span className="report-icon report-icon-violet">02</span>
                        <div>
                            <span className="eyebrow">REFLECT</span>
                            <h3>Behavioral questions</h3>
                        </div>
                    </div>
                    {report.behavioralQuestions?.length ? report.behavioralQuestions.map((item, index) => (
                        <QuestionCard item={item} index={index} key={`behavioral-${index}`} />
                    )) : <p className="empty-note">No behavioral questions were included in this report.</p>}
                </section>

                <section className="report-card" id="skill-gaps">
                    <div className="report-card-heading">
                        <span className="report-icon report-icon-amber">03</span>
                        <div>
                            <span className="eyebrow">PRIORITIZE</span>
                            <h3>Skills to strengthen</h3>
                        </div>
                    </div>
                    {report.skillGaps?.length ? (
                        <ul className="skill-list">
                            {report.skillGaps.map((gap, index) => (
                                <li key={`${gap.skill}-${index}`}>
                                    <span>{gap.skill}</span>
                                    <span className={`severity severity-${gap.severity}`}>{gap.severity}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="empty-note">No specific skill gaps were identified.</p>}
                </section>

                <section className="report-card" id="preparation-plan">
                    <div className="report-card-heading">
                        <span className="report-icon report-icon-green">04</span>
                        <div>
                            <span className="eyebrow">TAKE ACTION</span>
                            <h3>Your preparation plan</h3>
                        </div>
                    </div>
                    {report.preparationPlan?.length ? (
                        <div className="plan-list">
                            {report.preparationPlan.map((day, index) => (
                                <article className="plan-day" key={`${day.day}-${index}`}>
                                    <span className="plan-day-number">DAY {day.day}</span>
                                    <h4>{day.focus}</h4>
                                    {day.description && <p>{day.description}</p>}
                                    {day.tasks?.length > 0 && (
                                        <ul>
                                            {day.tasks.map((task, taskIndex) => <li key={taskIndex}>{task}</li>)}
                                        </ul>
                                    )}
                                </article>
                            ))}
                        </div>
                    ) : <p className="empty-note">No preparation plan was included in this report.</p>}
                </section>
            </div>
        </section>
    )
}

export default function Home() {
    const { user, loading, handleLogout } = useAuth()
    const navigate = useNavigate()
    const [resume, setResume] = useState(null)
    const [selfDescription, setSelfDescription] = useState("")
    const [jobDescription, setJobDescription] = useState("")
    const [report, setReport] = useState(null)
    const [error, setError] = useState("")
    const [resumeMessage, setResumeMessage] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isGeneratingResume, setIsGeneratingResume] = useState(false)
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const isBusy = isSubmitting || isGeneratingResume

    const handleResumeChange = (event) => {
        const file = event.target.files?.[0]
        setError("")
        if (!file) {
            setResume(null)
            return
        }
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
            setResume(null)
            setError("Please choose a PDF resume.")
            event.target.value = ""
            return
        }
        if (file.size > MAX_FILE_SIZE) {
            setResume(null)
            setError("Your PDF must be 3 MB or smaller.")
            event.target.value = ""
            return
        }
        setResume(file)
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError("")
        setResumeMessage("")
        if (!resume) {
            setError("Add your resume as a PDF to continue.")
            return
        }

        const formData = createResumeFormData()

        setIsSubmitting(true)
        try {
            const result = await generateInterviewReport(formData)
            setReport(result)
            requestAnimationFrame(() => document.getElementById("report")?.scrollIntoView({ behavior: "smooth" }))
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setIsSubmitting(false)
        }
    }

    const createResumeFormData = () => {
        const formData = new FormData()
        formData.append("resume", resume)
        formData.append("selfDescription", selfDescription.trim())
        formData.append("jobDescription", jobDescription.trim())
        return formData
    }

    const handleGenerateTargetedResume = async () => {
        setError("")
        setResumeMessage("")
        if (!resume) {
            setError("Add your resume as a PDF to continue.")
            return
        }
        if (!jobDescription.trim()) {
            setError("Add the job description to create a targeted resume.")
            return
        }

        setIsGeneratingResume(true)
        try {
            const pdf = await generateTargetedResume(createResumeFormData())
            const url = window.URL.createObjectURL(pdf)
            const link = document.createElement("a")
            link.href = url
            link.download = "targeted-resume.pdf"
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
            setResumeMessage("Your resume PDF is ready. Review it for accuracy before sending it.")
        } catch (requestError) {
            setError(await getResumeErrorMessage(requestError))
        } finally {
            setIsGeneratingResume(false)
        }
    }

    const handleSignOut = async () => {
        setError("")
        setIsLoggingOut(true)
        try {
            await handleLogout()
            navigate("/login")
        } catch (logoutError) {
            setError(getErrorMessage(logoutError))
        } finally {
            setIsLoggingOut(false)
        }
    }

    const resetReport = () => {
        setReport(null)
        window.scrollTo({ top: 0, behavior: "smooth" })
    }

    return (
        <div className="home-page">
            <header className="topbar">
                <a className="brand" href="#top" aria-label="Prepwise home">
                    <span className="brand-mark">P</span>
                    <span>prepwise<span className="brand-dot">.</span></span>
                </a>
                <nav className="topbar-links" aria-label="Main navigation">
                    <a href="#how-it-works">How it works</a>
                    {report && <a href="#report">Your report</a>}
                </nav>
                <div className="topbar-user">
                    <div className="user-avatar" aria-hidden="true">
                        {(user?.username || "U").slice(0, 1).toUpperCase()}
                    </div>
                    <span className="user-name">{user?.username || "Your account"}</span>
                    <button className="signout-button" onClick={handleSignOut} disabled={loading || isLoggingOut}>
                        {isLoggingOut ? "Signing out…" : "Sign out"}
                    </button>
                </div>
            </header>

            <main className="home-main" id="top">
                <section className="hero">
                    <div className="hero-copy">
                        <span className="hero-label"><span className="status-dot" /> YOUR PERSONAL INTERVIEW COACH</span>
                        <h1>Prepare with a plan.<br /><em>Show up confident.</em></h1>
                        <p>Turn your experience and the job description into focused interview practice, actionable feedback, and a plan you can follow.</p>
                    </div>
                    <div className="hero-art" aria-hidden="true">
                        <div className="hero-orbit orbit-one" />
                        <div className="hero-orbit orbit-two" />
                        <div className="hero-spark spark-one">✦</div>
                        <div className="hero-spark spark-two">✧</div>
                        <div className="hero-note">
                            <span className="note-check">✓</span>
                            <div><strong>One step at a time</strong><small>A plan made for your next role</small></div>
                        </div>
                        <div className="hero-center">P</div>
                    </div>
                </section>

                <section className="workspace-grid" id="create-report">
                    <div className="form-card">
                        <div className="card-heading">
                            <div>
                                <span className="eyebrow">LET'S GET STARTED</span>
                                <h2>Build your prep plan</h2>
                                <p>Share a few details so your practice is relevant to the role.</p>
                            </div>
                            <span className="step-count">01 <span>/ 03</span></span>
                        </div>

                        <form className="interview-form" onSubmit={handleSubmit}>
                            <div className="field">
                                <label htmlFor="resume">Your resume <span className="required-mark">*</span></label>
                                <p className="field-hint">PDF format, up to 3 MB</p>
                                <label className={`upload-zone ${resume ? "has-file" : ""}`} htmlFor="resume">
                                    <input id="resume" name="resume" type="file" accept=".pdf,application/pdf" onChange={handleResumeChange} />
                                    <span className="upload-icon" aria-hidden="true">↑</span>
                                    <span className="upload-copy">
                                        <strong>{resume ? resume.name : "Choose a PDF to upload"}</strong>
                                        <small>{resume ? `${(resume.size / 1024 / 1024).toFixed(2)} MB · Ready to upload` : "We'll use it to tailor your report"}</small>
                                    </span>
                                    <span className="browse-button">{resume ? "Change" : "Browse"}</span>
                                </label>
                            </div>

                            <div className="field">
                                <label htmlFor="selfDescription">A little about you <span className="optional-label">OPTIONAL</span></label>
                                <p className="field-hint">What are you proud of? What kind of work do you enjoy?</p>
                                <textarea
                                    id="selfDescription"
                                    name="selfDescription"
                                    rows="4"
                                    value={selfDescription}
                                    onChange={(event) => setSelfDescription(event.target.value)}
                                    placeholder="I’m a product designer with 4 years of experience. I enjoy turning complex problems into simple, thoughtful experiences…"
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="jobDescription">The role you're going for <span className="required-mark">*</span></label>
                                <p className="field-hint">Paste the job description so we can focus on what matters.</p>
                                <textarea
                                    id="jobDescription"
                                    name="jobDescription"
                                    rows="5"
                                    required
                                    value={jobDescription}
                                    onChange={(event) => setJobDescription(event.target.value)}
                                    placeholder="Paste the job description here…"
                                />
                            </div>

                            {error && <p className="form-error" role="alert">{error}</p>}

                            <div className="form-actions">
                                <button className="button generate-button" type="submit" disabled={isBusy || !jobDescription.trim()}>
                                    {isSubmitting ? (
                                        <><span className="spinner" aria-hidden="true" /> Building your report…</>
                                    ) : (
                                        <>Create my prep plan <span aria-hidden="true">↗</span></>
                                    )}
                                </button>
                                <button
                                    className="button resume-button"
                                    type="button"
                                    onClick={handleGenerateTargetedResume}
                                    disabled={isBusy || !resume || !jobDescription.trim()}
                                >
                                    {isGeneratingResume ? (
                                        <><span className="spinner" aria-hidden="true" /> Creating your resume…</>
                                    ) : (
                                        <>Download targeted resume <span aria-hidden="true">PDF ↓</span></>
                                    )}
                                </button>
                            </div>
                            {resumeMessage && <p className="form-success" role="status">{resumeMessage}</p>}
                            <p className="privacy-note"><span aria-hidden="true">◇</span> Your information is only used to create your report or targeted resume.</p>
                        </form>
                    </div>

                    <aside className="guide-card" id="how-it-works">
                        <span className="eyebrow">A LITTLE PREPARATION GOES A LONG WAY</span>
                        <h2>Everything you need to walk in ready.</h2>
                        <p className="guide-intro">Your report turns the role and your experience into a clear, practical next step.</p>
                        <div className="guide-list">
                            <div className="guide-item">
                                <span className="guide-number">01</span>
                                <div><strong>Know your fit</strong><p>See how your experience lines up with the role.</p></div>
                            </div>
                            <div className="guide-item">
                                <span className="guide-number">02</span>
                                <div><strong>Practice with purpose</strong><p>Prepare for tailored technical and behavioral questions.</p></div>
                            </div>
                            <div className="guide-item">
                                <span className="guide-number">03</span>
                                <div><strong>Focus your time</strong><p>Follow a day-by-day plan built around your skill gaps.</p></div>
                            </div>
                        </div>
                        <div className="guide-footer">
                            <span className="guide-spark">✳</span>
                            <p><strong>Small steps add up.</strong><br />Start with one focused practice session.</p>
                        </div>
                    </aside>
                </section>

                {report && <ReportResults report={report} onReset={resetReport} />}

                <footer className="page-footer">
                    <span>prepwise<span className="brand-dot">.</span></span>
                    <span>Make your next move with confidence.</span>
                </footer>
            </main>
        </div>
    )
}
